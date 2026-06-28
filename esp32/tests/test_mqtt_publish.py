import os
import sys
import pytest
import struct
from unittest.mock import MagicMock, patch

# Ensure esp32 directory is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from mqtt_publish import (
    _encode_string,
    _encode_remaining_length,
    _send_packet,
    _read_exact,
    _read_remaining_length,
    _read_packet,
    publish,
)


def test_encode_string():
    encoded = _encode_string("test")
    assert encoded == b"\x00\x04test"


def test_encode_remaining_length():
    assert _encode_remaining_length(0) == b"\x00"
    assert _encode_remaining_length(127) == b"\x7f"
    assert _encode_remaining_length(128) == b"\x80\x01"


def test_send_packet():
    sock = MagicMock()
    _send_packet(sock, 0x10, b"payload")
    sock.send.assert_called_once_with(b"\x10\x07payload")


def test_read_exact():
    sock = MagicMock()
    sock.recv.side_effect = [b"hel", b"lo"]
    assert _read_exact(sock, 5) == b"hello"


def test_read_exact_closed():
    sock = MagicMock()
    sock.recv.return_value = b""
    with pytest.raises(OSError, match="mqtt: socket closed"):
        _read_exact(sock, 5)


def test_read_remaining_length():
    sock = MagicMock()
    sock.recv.side_effect = [bytes([0x80]), bytes([0x01])]
    assert _read_remaining_length(sock) == 128


def test_read_packet():
    sock = MagicMock()
    # packet_type 0x20 (CONNACK), remaining length 2, bytes b'\x00\x00'
    sock.recv.side_effect = [bytes([0x20]), bytes([0x02]), b"\x00\x00"]
    packet_type, payload = _read_packet(sock)
    assert packet_type == 0x20
    assert payload == b"\x00\x00"


@patch("socket.socket")
@patch("ssl.wrap_socket", create=True)
def test_publish_success_tls(mock_ssl_wrap, mock_socket_cls):
    mock_sock = MagicMock()
    mock_socket_cls.return_value = mock_sock
    mock_ssl_sock = MagicMock()
    mock_ssl_wrap.return_value = mock_ssl_sock

    # Simulate responses for CONNACK and PUBACK
    connack = bytes([0x20]) + bytes([0x02]) + bytes([0x00, 0x00])
    
    # We need to capture the packet_id generated inside publish to mock puback correctly
    def fake_recv(size):
        if not hasattr(fake_recv, "step"):
            fake_recv.step = 0
        fake_recv.step += 1
        if fake_recv.step == 1:
            return bytes([0x20]) # connack header
        elif fake_recv.step == 2:
            return bytes([0x02]) # connack length
        elif fake_recv.step == 3:
            return bytes([0x00, 0x00]) # connack body
        elif fake_recv.step == 4:
            return bytes([0x40]) # puback header
        elif fake_recv.step == 5:
            return bytes([0x02]) # puback length
        elif fake_recv.step == 6:
            # extract packet_id from send calls on mock_ssl_sock
            return struct.pack("!H", fake_recv.packet_id)
        return b""

    fake_recv.packet_id = 12345
    mock_ssl_sock.recv.side_effect = fake_recv

    with patch("time.time", return_value=12345):
        publish("hivemq.cloud", 8883, "usr", "pwd", "topic/test", "hello", "client123", qos=1)

    mock_ssl_wrap.assert_called_once_with(mock_sock, server_hostname="hivemq.cloud")
    assert mock_ssl_sock.send.call_count == 3


@patch("socket.socket")
def test_publish_connection_rejected(mock_socket_cls):
    mock_sock = MagicMock()
    mock_socket_cls.return_value = mock_sock
    # Return connack rejection code 0x05
    mock_sock.recv.side_effect = [bytes([0x20]), bytes([0x02]), bytes([0x00, 0x05])]

    with pytest.raises(OSError, match="mqtt: connection rejected"):
        publish("localhost", 1883, "", "", "topic", "msg", "client1")
