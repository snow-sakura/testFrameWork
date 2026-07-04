"""
api_test 测试 — 由 AI 自动生成
"""
import yaml
from pathlib import Path
from testFrameWork.PageObject.auto_api_test_20260622_180837.api_test_page import ApiTestPage


class TestApiTest:
    """由 AI 生成的测试用例"""

    def test_api_test(self):
        """api_test 测试"""
        page = ApiTestPage()
        # 加载自动生成的测试数据
        data_path = Path(__file__).parent.parent.parent / \
            "Data" / "DataDriver" / "YamlDriver" / "auto_api_test_20260622_180837" / "api_test_data.yaml"
        if data_path.exists():
            with open(data_path, encoding="utf-8") as f:
                case_data = yaml.safe_load(f)
        else:
            case_data = {}
        response = page.api_test(**(case_data[0] if isinstance(case_data, list) else case_data))
        page.assert_success(response)
        assert response.status_code == 200, f"状态码错误: {response.status_code}"
