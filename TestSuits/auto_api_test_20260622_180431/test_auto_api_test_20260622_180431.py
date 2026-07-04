"""
api_test 测试 — 由 AI 自动生成
"""
import pytest
from testFrameWork.Base.baseData import DataDriver
from testFrameWork.PageObject.auto_api_test_20260622_180431.api_test_page import ApiTestPage


class TestApiTest:
    """由 AI 生成的测试用例"""

    @pytest.mark.parametrize("case_data", DataDriver().get_case_data("api_test_data"))
    def test_api_test(self, case_data):
        """api_test 测试"""
        page = ApiTestPage()
        response = page.api_test(**case_data)
        page.assert_success(response)
    assert response.status_code == 200, f"状态码错误: {response.status_code}"
