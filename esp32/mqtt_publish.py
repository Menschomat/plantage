import socket
import struct
import time
import ssl


def _encode_string(value):
    data = value.encode("utf-8")
    return struct.pack("!H", len(data)) + data


def _encode_remaining_length(length):
    encoded = bytearray()
    while True:
        byte = length % 128
        length //= 128
        if length > 0:
            byte |= 0x80
        encoded.append(byte)
        if length == 0:
            return bytes(encoded)


def _send_packet(sock, packet_type, payload):
    sock.send(bytes([packet_type]) + _encode_remaining_length(len(payload)) + payload)


def _read_exact(sock, size):
    data = b""
    while len(data) < size:
        chunk = sock.recv(size - len(data))
        if not chunk:
            raise OSError("mqtt: socket closed")
        data += chunk
    return data


def _read_remaining_length(sock):
    multiplier = 1
    value = 0
    while True:
        byte = sock.recv(1)[0]
        value += (byte & 127) * multiplier
        if (byte & 128) == 0:
            return value
        multiplier *= 128


def _read_packet(sock):
    packet_type = sock.recv(1)[0]
    remaining_length = _read_remaining_length(sock)
    return packet_type, _read_exact(sock, remaining_length)


def publish(host, port, username, password, topic, payload, client_id, qos=1):
    sock = socket.socket()
    sock.settimeout(8)
    sock.connect((host, port))

    if int(port) == 8883:
        sock = ssl.wrap_socket(sock, server_hostname=host)

    try:
        flags = 0x02
        variable_header = _encode_string("MQTT") + bytes([4, flags, 0, 60])
        connect_payload = _encode_string(client_id)

        if username:
            flags |= 0x80
            connect_payload += _encode_string(username)
        if password:
            flags |= 0x40
            connect_payload += _encode_string(password)

        variable_header = _encode_string("MQTT") + bytes([4, flags, 0, 60])
        _send_packet(sock, 0x10, variable_header + connect_payload)

        packet_type, packet = _read_packet(sock)
        if packet_type != 0x20 or len(packet) < 2 or packet[1] != 0:
            raise OSError("mqtt: connection rejected")

        packet_id = int(time.time()) & 0xFFFF
        publish_flags = 0x30 if qos == 0 else 0x32
        publish_payload = _encode_string(topic)
        if qos == 1:
            publish_payload += struct.pack("!H", packet_id)
        publish_payload += payload.encode("utf-8")
        _send_packet(sock, publish_flags, publish_payload)

        if qos == 1:
            packet_type, packet = _read_packet(sock)
            if packet_type != 0x40 or packet != struct.pack("!H", packet_id):
                raise OSError("mqtt: puback missing")

        _send_packet(sock, 0xE0, b"")
    finally:
        sock.close()
