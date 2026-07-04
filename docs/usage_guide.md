# 使用指南

## 目录

1. [环境准备](#环境准备)
2. [配置文件说明](#配置文件说明)
3. [HTTP 接口测试](#http-接口测试)
4. [Web UI 测试](#web-ui-测试)
5. [客户端测试](#客户端测试)
6. [数据驱动](#数据驱动)
7. [测试报告](#测试报告)
8. [邮件通知](#邮件通知)

## 环境准备

### 安装 Python

确保安装 Python 3.8 或更高版本：

```bash
python --version
```

### 安装依赖

```bash
pip install -r requirements.txt
```

### WebDriver 配置

根据浏览器类型下载对应的 WebDriver，并放入 `Driver/` 目录：

| 浏览器 | WebDriver | 下载地址 |
|--------|-----------|----------|
| Chrome | chromedriver | https://sites.google.com/chromium.org/driver/ |
| Firefox | geckodriver | https://github.com/mozilla/geckodriver/releases |
| Edge | msedgedriver | https://developer.microsoft.com/en-us/microsoft-edge/tools/webdriver/ |

> 注意：WebDriver 版本必须与浏览器版本匹配。

## 配置文件说明

配置文件位于 `Config/配置文件.ini`，包含以下配置项：

### 客户端自动化配置

```ini
[客户端自动化配置]
duration = 0.2           # 操作间隔时间（秒）
interval = 0.25          # 输入间隔时间（秒）
minsearchtime = 5        # 图片最小搜索时间（秒）
confidence = 0.97        # 图片匹配置信度（0-1）
grayscale = True         # 是否使用灰度匹配
```

### Web 自动化配置

```ini
[WEB自动化配置]
browser = Chrome         # 浏览器类型：Chrome/Firefox/Edge
```

### 日志打印配置

```ini
[日志打印配置]
format = %(asctime)s - %(name)s - %(levelname)s - %(message)s
level = INFO             # 日志级别
stream_handler_level = DEBUG  # 控制台日志级别
file_handler_level = DEBUG    # 文件日志级别
```

### 邮件发送配置

```ini
[邮件发送配置]
host = smtp.qq.com       # SMTP 服务器地址
port = 465               # SMTP 端口
send_email = your@qq.com # 发送邮箱
receive_email = ['a@qq.com', 'b@qq.com']  # 接收邮箱列表
pwd = password           # 邮箱密码/授权码
sender = 测试中心        # 发件人名称
subject = %s测试报告     # 邮件主题
```

### 数据库配置

```ini
[数据库配置]
dbtype = mysql           # 数据库类型
host = 127.0.0.1        # 数据库地址
port = 3306              # 数据库端口
user = username          # 用户名
password = password      # 密码
database = test          # 数据库名称
charset = utf8           # 字符集
```

### 项目运行设置

```ini
[项目运行设置]
auto_type = HTTP         # 测试类型：HTTP/WEB/CLIENT
report_type = HTML       # 报告类型：HTML/XML/ALLURE
data_driver_type = YamlDriver  # 数据驱动类型：YamlDriver/ExcelDriver
test_project_name = p03_http_gjxt  # 测试项目名称
test_url = https://example.com    # 测试地址
send_email = YES         # 是否发送邮件：YES/NO
```

## HTTP 接口测试

### 1. 定义接口元素

在 `Data/DataElement/{项目名}/` 目录下创建 YAML 文件，定义接口信息：

```yaml
login_api:
  method: POST
  url: /api/login
  headers:
    Content-Type: application/json
  json:
    username: ${username}
    password: ${password}

get_user_info:
  method: GET
  url: /api/user/info
  headers:
    Authorization: Bearer ${token}
```

### 2. 创建页面对象

在 `PageObject/{项目名}/` 目录下创建 Python 文件：

```python
from testFrameWork.Base.baseAutoHttp import BaseAutoHttp

class ApiLoginPage(BaseAutoHttp):
    def __init__(self):
        super().__init__('接口元素信息-登录')
    
    def login(self, username, password):
        change_data = {
            'username': username,
            'password': password
        }
        return self.request_base('login_api', change_data)
```

### 3. 编写测试用例

在 `TestSuits/{项目名}/` 目录下创建测试文件：

```python
import pytest
from testFrameWork.Base.baseData import DataDriver
from PageObject.p03_http_gjxt.api_login_page import ApiLoginPage

class TestApiLogin:
    @pytest.mark.parametrize('case_data', DataDriver().get_case_data('api_test_data'))
    def test_login(self, case_data):
        api = ApiLoginPage()
        response = api.login(case_data['username'], case_data['password'])
        assert response.status_code == case_data['expected_code']
```

## Web UI 测试

### 1. 定义页面元素

在 `Data/DataElement/{项目名}/` 目录下创建 YAML 文件：

```yaml
login:
  username: ['id', 'username']
  password: ['id', 'password']
  loginbtn: ['xpath', '//button[@type="submit"]']
```

### 2. 创建页面对象

```python
from testFrameWork.Base.baseAutoWeb import BaseAutoWeb

class WebLoginPage(BaseAutoWeb):
    def __init__(self):
        super().__init__('01登录页面元素信息')
    
    def login(self, username, password):
        self.send_keys('login/username', username)
        self.send_keys('login/password', password)
        self.click('login/loginbtn')
```

### 3. 编写测试用例

```python
import pytest
from testFrameWork.Base.baseData import DataDriver
from PageObject.p02_web_gjxt.web_login_page import WebLoginPage

class TestWebLogin:
    @pytest.mark.parametrize('case_data', DataDriver().get_case_data('web_test_data'))
    def test_login(self, case_data):
        page = WebLoginPage()
        page.get_url(self.config['TEST_URL'])
        page.login(case_data['username'], case_data['password'])
        assert page.get_title() == case_data['expected_title']
```

## 客户端测试

### 1. 准备图片素材

将需要识别的图片放入 `Data/DataElement/{项目名}/` 目录下。

### 2. 创建页面对象

```python
from testFrameWork.Base.baseAutoClient import BaseGuiAutoClient

class ClientLoginPage(BaseGuiAutoClient):
    def login(self, username, password):
        self.click_picture('login_button.png')
        self.type(username)
        self.hotkey('tab')
        self.type(password)
        self.hotkey('enter')
```

### 3. 编写测试用例

```python
import pytest
from PageObject.p01_client_xsglxt.client_login_page import ClientLoginPage

class TestClientLogin:
    def test_login(self):
        client = ClientLoginPage()
        client.login('admin', '123456')
```

## 数据驱动

### YAML 数据驱动

在 `Data/DataDriver/YamlDriver/{项目名}/` 目录下创建 YAML 文件：

```yaml
- case_id: TC001
  case_name: 正常登录
  username: admin
  password: 123456
  expected_code: 200

- case_id: TC002
  case_name: 密码错误
  username: admin
  password: wrong_password
  expected_code: 401
```

### Excel 数据驱动

在 `Data/DataDriver/ExcelDriver/{项目名}/` 目录下创建 Excel 文件，第一行为表头，后续行为测试数据。

### 使用数据驱动

```python
from testFrameWork.Base.baseData import DataDriver

@pytest.mark.parametrize('case_data', DataDriver().get_case_data('test_data'))
def test_case(self, case_data):
    # case_data 包含 YAML/Excel 中的一行数据
    print(case_data['case_id'])
    print(case_data['case_name'])
```

## 测试报告

### HTML 报告

```bash
python -m pytest TestSuits/p03_http_gjxt/ -s -v --html=Reports/HTML/auto_reports.html --self-contained-html
```

报告生成在 `Reports/HTML/auto_reports.html`。

### XML 报告

```bash
python -m pytest TestSuits/p03_http_gjxt/ -s -v --junitxml=Reports/XML/auto_reports.xml
```

报告生成在 `Reports/XML/auto_reports.xml`。

### Allure 报告

```bash
# 生成测试结果
python -m pytest TestSuits/p03_http_gjxt/ -s -v --alluredir=Reports/ALLURE/Result

# 生成报告
allure generate Reports/ALLURE/Result -o Reports/ALLURE/Report --clean

# 启动报告服务
allure serve Reports/ALLURE/Result
```

报告生成在 `Reports/ALLURE/Report/`。

## 邮件通知

### 配置邮件

在 `Config/配置文件.ini` 中配置邮件参数，然后设置 `send_email = YES`。

### 自动发送

运行测试时，框架会自动发送邮件：

```bash
python RunMain/run.py
```

邮件包含测试报告附件。