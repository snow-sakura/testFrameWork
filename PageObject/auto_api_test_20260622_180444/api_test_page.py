"""
api_test — PageObject，由 AI 自动生成
生成时间: 2026-06-22 18:04:44.019022
"""
from testFrameWork.Base.baseAutoHttp import BaseAutoHttp


class ApiTestPage(BaseAutoHttp):
    """由 AI 生成的 API 测试页面对象"""

    def __init__(self):
        super().__init__("api_test")

    def api_test(self, **kwargs):
        """调用 api_test API"""
        change_data = {} if False else None
        return self.request_base("api_test_api", change_data=change_data)

    def assert_success(self, response):
        """默认断言: 状态码 200"""
        assert response.status_code == 200, f"期望 200，实际 {response.status_code}"
