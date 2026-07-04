# testFrameWork

Python 多层自动化测试框架，支持三种自动化类型：**HTTP 接口自动化**、**WEB UI 自动化**、**CLIENT 桌面客户端自动化**。

## 功能特性

- 🚀 **多类型支持**: 一套框架支持 HTTP 接口测试、Web UI 测试、桌面客户端测试
- 📁 **三层架构**: 数据层(DataElement) → 操作层(PageObject) → 用例层(TestSuits)
- 📊 **数据驱动**: 支持 YAML 和 Excel 两种数据驱动方式
- 📋 **多报告格式**: 支持 HTML、XML、Allure 三种报告格式
- 📧 **邮件通知**: 测试完成后自动发送邮件报告
- 📝 **日志系统**: 完善的日志记录和管理
- 🖼️ **失败截图**: 自动截图保存失败场景

## 技术栈

| 类型 | 技术 |
|------|------|
| 语言 | Python 3.8+ |
| HTTP 测试 | requests |
| Web 测试 | Selenium WebDriver |
| 客户端测试 | pyautogui |
| 测试框架 | pytest |
| 报告生成 | pytest-html, allure-pytest |
| 数据解析 | PyYAML, openpyxl |
| 邮件发送 | smtplib |

## 项目结构

```
testFrameWork/
├── Config/                    # 配置文件
│   └── 配置文件.ini            # 核心配置文件
├── Base/                      # 框架基础层
│   ├── basePath.py            # 全局路径管理
│   ├── baseContainer.py       # 全局变量管理器
│   ├── baseData.py            # 数据读取和数据驱动
│   ├── baseAutoWeb.py         # Web 自动化基础类
│   ├── baseAutoHttp.py        # HTTP 自动化基础类
│   ├── baseAutoClient.py      # 客户端自动化基础类
│   ├── baseYaml.py            # YAML 读写工具
│   ├── baseExcel.py           # Excel 数据读取
│   ├── baseLogger.py          # 日志配置
│   ├── baseUtils.py           # 工具函数
│   ├── baseSendEmail.py       # 邮件发送
│   └── baseGuiRun.py          # GUI 运行器
├── PageObject/                # 页面对象层
│   ├── p01_client_xsglxt/     # 客户端测试页面对象
│   ├── p02_web_gjxt/          # Web 测试页面对象
│   └── p03_http_gjxt/         # HTTP 测试页面对象
├── TestSuits/                 # 测试用例层
│   ├── p01_client_xsglxt/     # 客户端测试用例
│   ├── p02_web_gjxt/          # Web 测试用例
│   └── p03_http_gjxt/         # HTTP 测试用例
├── Data/                      # 测试数据
│   ├── DataElement/           # 元素/接口定义 YAML
│   ├── DataDriver/            # 用例参数化数据
│   └── Temp/                  # 临时文件
├── Driver/                    # WebDriver 二进制文件
├── Reports/                   # 测试报告输出
├── RunMain/                   # 运行入口
│   ├── run.py                 # CLI 入口
│   └── runClient.py           # GUI 入口
├── ExtTools/                  # 扩展工具
├── conftest.py                # pytest 配置
└── requirements.txt           # 依赖清单
```

## 快速开始

### 环境要求

- Python 3.8+
- Chrome/Firefox/Edge 浏览器（用于 Web 测试）
- ChromeDriver/FirefoxDriver/EdgeDriver（与浏览器版本匹配）

### 安装依赖

```bash
pip install -r requirements.txt
```

### 配置文件

编辑 `Config/配置文件.ini` 配置测试参数：

```ini
[项目运行设置]
auto_type = HTTP              # 测试类型: HTTP/WEB/CLIENT
report_type = HTML            # 报告类型: HTML/XML/ALLURE
data_driver_type = YamlDriver # 数据驱动类型: YamlDriver/ExcelDriver
test_project_name = p03_http_gjxt  # 测试项目名称
test_url = https://example.com    # 测试地址
send_email = YES              # 是否发送邮件
```

### 运行测试

#### CLI 模式

```bash
# 运行全部测试（根据配置文件设置）
python RunMain/run.py

# 运行指定测试用例
python -m pytest TestSuits/p03_http_gjxt/ -s -v

# 运行单个测试文件
python -m pytest TestSuits/p03_http_gjxt/test_http_gjxt.py -s -v

# 运行单个测试方法
python -m pytest TestSuits/p03_http_gjxt/test_http_gjxt.py::TestApiCase01::test_api_login_case01 -s -v

# 生成 HTML 报告
python -m pytest TestSuits/p03_http_gjxt/ -s -v --html=Reports/HTML/auto_reports.html --self-contained-html
```

#### GUI 模式

```bash
python RunMain/runClient.py
```

## 核心约定

### 三层架构

1. **数据层 (Data/DataElement/)**: YAML 文件定义元素定位或接口信息，支持 `${var}` 模板变量替换
2. **操作层 (PageObject/)**: 继承基础类，封装业务操作方法
3. **用例层 (TestSuits/)**: pytest 用例，通过 `@pytest.mark.parametrize` + `DataDriver` 实现数据驱动

### YAML 数据文件

**DataElement YAML 示例（接口定义）**:

```yaml
login_api:
  method: POST
  url: /api/login
  headers:
    Content-Type: application/json
  json:
    username: ${username}
    password: ${password}
```

**DataDriver YAML 示例（测试数据）**:

```yaml
- case_id: TC001
  case_name: 正常登录
  username: admin
  password: 123456
  expected_code: 200
```

## 测试报告

框架支持三种报告格式：

1. **HTML 报告**: 使用 `pytest-html` 生成，适合快速查看测试结果
2. **XML 报告**: JUnit 格式，适合 CI/CD 集成
3. **Allure 报告**: 交互式报告，需要安装 Allure CLI

```bash
# 生成 Allure 报告
python -m pytest TestSuits/p03_http_gjxt/ -s -v --alluredir=Reports/ALLURE/Result
allure generate Reports/ALLURE/Result -o Reports/ALLURE/Report --clean
```

## 邮件通知

框架支持测试完成后自动发送邮件报告。需要在配置文件中设置邮件参数：

```ini
[邮件发送配置]
host = smtp.qq.com
port = 465
send_email = your_email@qq.com
receive_email = ['receiver1@qq.com', 'receiver2@qq.com']
pwd = your_email_password
subject = %s测试报告
```

## 扩展工具

框架提供以下扩展工具：

- **数据库操作**: `ExtTools/dbbase.py` - 支持 MySQL 数据库操作
- **Shell 命令**: `ExtTools/shellbase.py` - 执行系统命令

## 目录说明

| 目录 | 说明 |
|------|------|
| Config/ | 全局配置文件 |
| Base/ | 框架核心基础类 |
| PageObject/ | 页面对象模式实现 |
| TestSuits/ | pytest 测试用例 |
| Data/DataElement/ | 元素和接口定义 |
| Data/DataDriver/ | 测试数据（数据驱动） |
| Data/Temp/ | 临时文件和截图 |
| Driver/ | WebDriver 驱动文件 |
| Reports/ | 测试报告输出 |
| RunMain/ | 测试运行入口 |
| ExtTools/ | 扩展工具 |
| Log/ | 日志文件 |

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！