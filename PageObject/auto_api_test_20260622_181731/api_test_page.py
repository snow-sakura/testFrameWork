"""
api_test — PageObject，由 AI 自动生成
生成时间: 2026-06-22 18:17:31.926702
"""
import os
import yaml
import requests
import urllib3
from urllib.parse import urljoin
from configparser import RawConfigParser
from pathlib import Path
from testFrameWork.Base.basePath import BasePath as BP
from testFrameWork.Base.baseLogger import BaseLogger
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

logger = BaseLogger('api_test_page.py').get_logger()

# 项目配置
_config_path = BP.CONFIG_FILE
_config = RawConfigParser()
_config.read(str(_config_path), encoding="utf-8")
_config_section = _config["项目运行设置"]
TEST_URL = _config_section["test_url"]


class ApiTestPage:
    """由 AI 生成的 API 测试页面对象"""

    def __init__(self):
        # 加载自动生成的 API 定义 YAML
        yaml_path = os.path.join(BP.DATA_ELEMENT_PATH, "auto_api_test_20260622_181731", "api_test.yaml")
        with open(yaml_path, encoding="utf-8") as f:
            self.yaml_data = yaml.safe_load(f)

    def api_test(self, **kwargs):
        """调用 api_test API"""
        api_key = list(self.yaml_data.keys())[0]
        api_info = self.yaml_data[api_key].copy()
        # 构造完整 URL
        api_info["url"] = urljoin(TEST_URL, api_info["url"])
        api_info["verify"] = False
        # 传递参数：POST/PUT/PATCH 用 json，GET/DELETE 用 params
        if kwargs:
            method = api_info.get("method", "get").lower()
            if method in ("post", "put", "patch"):
                api_info["json"] = kwargs
            else:
                api_info["params"] = kwargs
        logger.info(f"请求 {api_info['method']} {api_info['url']}")
        return requests.session().request(**api_info)

    def assert_success(self, response):
        """默认断言: 状态码 200"""
        assert response.status_code == 200, f"期望 200，实际 {response.status_code}"
