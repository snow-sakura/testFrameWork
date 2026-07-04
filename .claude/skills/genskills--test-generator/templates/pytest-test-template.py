"""pytest test template.

Structure follows Arrange-Act-Assert. Test names describe BEHAVIOR.
Run with: pytest -q path/to/this_test.py
"""

import pytest

from mypackage.module import function_under_test


# --- Fixtures: reusable, isolated setup ---
@pytest.fixture
def sample_items():
    """Provide a fresh list of items for each test (function scope = isolation)."""
    return [{"price": 10}, {"price": 5}]


# --- Happy path ---
def test_returns_expected_total_for_valid_items(sample_items):
    # Arrange (via fixture)
    # Act
    result = function_under_test(sample_items)
    # Assert
    assert result == 15


# --- Edge cases (parametrized: one test, many inputs) ---
@pytest.mark.parametrize(
    "items,expected",
    [
        ([], 0),
        ([{"price": 0}], 0),
        ([{"price": 1}] * 1000, 1000),  # large input
    ],
)
def test_handles_boundary_inputs(items, expected):
    assert function_under_test(items) == expected


# --- Error cases ---
def test_raises_keyerror_when_price_missing():
    with pytest.raises(KeyError):
        function_under_test([{}])


def test_raises_typeerror_on_none():
    with pytest.raises(TypeError, match="iterable"):
        function_under_test(None)


# --- Async (requires pytest-asyncio) ---
@pytest.mark.asyncio
async def test_async_fetch_resolves(monkeypatch):
    async def fake_fetch(_):
        return 42

    monkeypatch.setattr("mypackage.module.fetch_remote", fake_fetch)
    result = await function_under_test([])
    assert result == 42


# --- Mocking external boundaries ---
def test_calls_external_service_once(mocker):
    mock = mocker.patch("mypackage.module.fetch_remote", return_value=1)
    function_under_test([])
    mock.assert_called_once()
