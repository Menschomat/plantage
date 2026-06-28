import sys
from unittest.mock import MagicMock

# Create mock hardware modules for MicroPython environment
mock_machine = MagicMock()
mock_machine.ADC.ATTN_11DB = 3
mock_machine.ADC.WIDTH_12BIT = 3

mock_network = MagicMock()
mock_network.STA_IF = 0
mock_network.AP_IF = 1

sys.modules['machine'] = mock_machine
sys.modules['network'] = mock_network
