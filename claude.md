# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

Python 多层自动化测试框架，支持三种自动化类型：
- **HTTP** — 基于 `requests` 的接口自动化
- **WEB** — 基于 Selenium WebDriver 的 UI 自动化
- **CLIENT** — 基于 `pyautogui` 的桌面客户端自动化（图像识别模拟鼠标键盘）

## 常用命令

```bash
# 运行全部测试（根据配置.ini 中的设置运行对应项目）
cd /Users/snow-sakura/sakura/testFrameWork && python RunMain/run.py

# 带参数运行（覆盖配置）
cd /Users/snow-sakura/sakura/testFrameWork && python -m pytest TestSuits/p03_http_gjxt/ -s -v

# 运行单个测试文件
cd /Users/snow-sakura/sakura/testFrameWork && python -m pytest TestSuits/p03_http_gjxt/test_http_gjxt.py -s -v

# 运行单个测试方法
cd /Users/snow-sakura/sakura/testFrameWork && python -m pytest TestSuits/p03_http_gjxt/test_http_gjxt.py::TestApiCase01::test_api_login_case01 -s -v

# 生成 HTML 报告
cd /Users/snow-sakura/sakura/testFrameWork && python -m pytest TestSuits/p03_http_gjxt/ -s -v --html=Reports/HTML/auto_reports.html --self-contained-html

# 客户端模式运行（含 GUI 选择界面）
cd /Users/snow-sakura/sakura/testFrameWork && python RunMain/runClient.py
```

## 架构

```
testFrameWork/
├── Config/                   # 配置：测试类型/报告类型/浏览器/邮箱/数据库
│   └── 配置文件.ini           # 核心配置文件，控制全部行为
├── Base/                     # 框架基础层
│   ├── basePath.py           # 全局路径管理（单文件、全项目所有路径集中定义）
│   ├── baseContainer.py      # 全局变量管理器（单例 GlobalVar，存储 driver/config）
│   ├── baseData.py           # DataElement（读取 YAML 元素定义+模板变量替换）
│   │                         # DataDriver（数据驱动：从 YAML/Excel 读取用例参数）
│   ├── baseAutoWeb.py        # WEB 自动化：Selenium 封装（元素定位/点击/输入/iframe/JS）
│   ├── baseAutoHttp.py       # HTTP 自动化：requests.Session 封装
│   ├── baseAutoClient.py     # 客户端自动化：pyautogui 图片识别+键盘鼠标
│   ├── baseYaml.py           # YAML 读写工具
│   ├── baseExcel.py          # Excel 数据读取（数据驱动备选）
│   ├── baseLogger.py         # 日志配置（logging 封装）
│   ├── baseUtils.py          # 工具函数（INI 读取/zip/文件清理）
│   ├── baseSendEmail.py      # 邮件发送
│   └── baseGuiRun.py         # 客户端 GUI 运行器（tkinter 界面）
├── PageObject/               # 页面对象层（每个模块一个类，继承 Base 层）
│   ├── p01_client_xsglxt/    # 客户端测试 - 项目1
│   ├── p02_web_gjxt/         # Web 测试 - 页面对象（login/article/file）
│   ├── p03_http_gjxt/        # HTTP 测试 - 页面对象（login/article/file API）
│   └── project02_auto_test/  # 项目2
├── TestSuits/                # 测试用例层（pytest 用例，调用 PageObject）
│   ├── p02_web_gjxt/         # Web 测试用例（含 conftest.py）
│   ├── p03_http_gjxt/        # HTTP 测试用例（含 conftest.py）
│   └── project02_auto_test/  # 项目2 测试用例
├── Data/                     # 测试数据
│   ├── DataElement/          # 元素/接口定义 YAML（含 ${var} 模板变量）
│   ├── DataDriver/           # 用例参数化数据（YAML/Excel）
│   └── Temp/                 # 临时文件
├── Driver/                   # WebDriver 二进制文件
├── Reports/                  # 测试报告输出
├── RunMain/                  # 运行入口
│   ├── run.py                # CLI 入口：读配置 → 跑 pytest → 发邮件
│   └── runClient.py          # 客户端入口：GUI 选用例/自动跑 → 发邮件
├── ExtTools/                 # 扩展工具（shell、数据库操作）
└── conftest.py               # 根级 pytest 配置（driver fixture/截图/报告定制）
```

## 核心约定

### 三层架构（数据→操作→用例）

测试文件遵循 **三层分离**：

1. **Data/DataElement/ 中的 YAML** — 定义元素定位或接口信息（含 `${var}` 模板变量，运行时由 `string.Template` 替换）
2. **PageObject/ 中的类** — 继承 `BaseAutoWeb`/`BaseAutoHttp`/`BaseGuiAutoClient`，封装业务操作
3. **TestSuits/ 中的 pytest 类** — 通过 `@pytest.mark.parametrize` + `DataDriver` 实现数据驱动

### 类型切换

修改 `Config/配置文件.ini` 中的 `AUTO_TYPE`（HTTP/WEB/CLIENT）和 `TEST_PROJECT_NAME` 切换不同的测试类型和项目。

### YAML 元素文件

- DataElement 目录按项目划分子目录
- YAML 文件名为 `*.yaml`，不含扩展名即为 `yaml_name`
- 支持 `string.Template` 变量替换：`${var_name}`，通过 `change_data` 字典传入

### 数据驱动

DataDriver 支持 `YamlDriver` 和 `ExcelDriver` 两种方式，由配置 `DATA_DRIVER_TYPE` 控制。注入 pytest 用例使用 `@pytest.mark.parametrize('case_data', DataDriver().get_case_data('文件名'))`。

### 报告

- HTML 报告使用 `pytest-html` 插件（`--html=... --self-contained-html`）
- Allure 报告需安装 Allure CLI
- 失败自动截图（WEB 用 Selenium 截图，CLIENT 用 PIL 截屏）
