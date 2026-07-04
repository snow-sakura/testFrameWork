# API 参考文档

## 目录

1. [Base 模块](#base-模块)
   - [BasePath](#basepath)
   - [BaseContainer](#basecontainer)
   - [BaseData](#basedata)
   - [BaseAutoWeb](#baseautoweb)
   - [BaseAutoHttp](#baseautohttp)
   - [BaseAutoClient](#baseautoclient)
   - [BaseLogger](#baselogger)
   - [BaseUtils](#baseutils)
   - [BaseYaml](#baseyaml)
   - [BaseExcel](#baseexcel)
   - [BaseSendEmail](#basesendemail)
2. [ExtTools 模块](#exttools-模块)

---

## Base 模块

### BasePath

全局路径管理类，集中定义项目所有路径。

**属性**:

| 属性名 | 类型 | 说明 |
|--------|------|------|
| PROJECT_ROOT | str | 项目根目录 |
| CONFIG_PATH | str | 配置文件目录 |
| CONFIG_FILE | str | 配置文件路径 |
| DATA_PATH | str | 数据目录 |
| DATA_DRIVER_PATH | str | 数据驱动目录 |
| DATA_ELEMENT_PATH | str | 元素定义目录 |
| TEMP_PATH | str | 临时文件目录 |
| SCREENSHOT_PATH | str | 截图目录 |
| SCREENSHOT_PIC | str | 默认截图路径 |
| DRIVER_PATH | str | WebDriver 目录 |
| LOG_PATH | str | 日志目录 |
| REPORT_PATH | str | 报告目录 |
| ALLURE_PATH | str | Allure 报告目录 |
| ALLURE_REPORT_PATH | str | Allure 报告输出目录 |
| ALLURE_RESULT_PATH | str | Allure 测试结果目录 |
| HTML_PATH | str | HTML 报告目录 |
| XML_PATH | str | XML 报告目录 |
| TEST_SUIT_DIR | str | 测试用例目录 |
| TESTCASES | str | 临时用例文件路径 |
| TEMPCASES | str | 临时用例备份路径 |

**使用示例**:

```python
from testFrameWork.Base.basePath import BasePath as BP

print(BP.PROJECT_ROOT)
print(BP.CONFIG_FILE)
```

---

### BaseContainer

全局变量管理器，使用单例模式存储全局变量。

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| get_var(key) | key: str | Any | 获取全局变量 |
| set_var(key, value) | key: str, value: Any | None | 设置全局变量 |

**使用示例**:

```python
from testFrameWork.Base.baseContainer import GlobalVar

gm = GlobalVar()
gm.set_var('driver', webdriver.Chrome())
driver = gm.get_var('driver')
```

---

### BaseData

包含两个核心类：`DataElement` 和 `DataDriver`。

#### DataElement

读取 YAML 元素定义文件，支持模板变量替换。

**构造方法**:

```python
DataElement(yaml_name=None)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| yaml_name | str | YAML 文件名（不含扩展名），客户端模式可省略 |

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| get_element_data(change_data=None) | change_data: dict | dict | 获取元素数据，支持模板变量替换 |

**使用示例**:

```python
from testFrameWork.Base.baseData import DataElement

data = DataElement('接口元素信息-登录')
change_data = {'username': 'admin', 'password': '123456'}
result = data.get_element_data(change_data)
```

#### DataDriver

数据驱动类，从 YAML/Excel 读取测试数据。

**构造方法**:

```python
DataDriver()
```

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| get_case_data(yaml_name) | yaml_name: str | list/dict | 获取测试用例数据 |

**使用示例**:

```python
from testFrameWork.Base.baseData import DataDriver

driver = DataDriver()
case_data = driver.get_case_data('api_test_data')
```

---

### BaseAutoWeb

Web 自动化基础类，封装 Selenium WebDriver 操作。

**构造方法**:

```python
BaseAutoWeb(yaml_name)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| yaml_name | str | YAML 元素文件名（不含扩展名） |

**属性**:

| 属性名 | 类型 | 说明 |
|--------|------|------|
| driver | WebDriver | Selenium WebDriver 实例 |
| t | float | 轮询间隔时间（秒） |
| timeout | int | 等待超时时间（秒） |

**核心方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| find_element(locator, change_data=None) | locator: str | WebElement | 定位单个元素 |
| find_elements(locator, change_data=None) | locator: str | list[WebElement] | 定位多个元素 |
| get_url(url) | url: str | None | 打开指定 URL |
| click(locator, change_data=None) | locator: str | None | 点击元素 |
| send_keys(locator, text, change_data=None) | locator: str, text: str | None | 输入文本 |
| clear(locator, change_data=None) | locator: str | None | 清空输入框 |
| get_text(locator, change_data=None) | locator: str | str | 获取元素文本 |
| get_attribute(locator, attribute, change_data=None) | locator: str, attribute: str | str | 获取元素属性 |
| get_title() | 无 | str | 获取页面标题 |
| switch_to_iframe(locator, change_data=None) | locator: str | None | 切换到 iframe |
| switch_to_iframe_out() | 无 | None | 切换到默认页面 |
| get_handles() | 无 | list | 获取所有窗口句柄 |
| switch_to_handle(index=-1) | index: int | None | 切换窗口 |
| js_scroll_to_end(x=0) | x: int | bool | 滚动到底部 |
| js_scroll_to_top() | 无 | bool | 滚动到顶部 |
| alert_accept() | 无 | bool | 确认 alert |
| alert_dismiss() | 无 | bool | 取消 alert |
| select_by_index(locator, index=0, change_data=None) | locator: str, index: int | WebElement | 通过索引选择 |
| select_by_value(locator, value, change_data=None) | locator: str, value: str | WebElement | 通过 value 选择 |
| select_by_text(locator, text, change_data=None) | locator: str, text: str | WebElement | 通过文本选择 |

**使用示例**:

```python
from testFrameWork.Base.baseAutoWeb import BaseAutoWeb

web = BaseAutoWeb('01登录页面元素信息')
web.get_url('https://example.com')
web.send_keys('login/username', 'admin')
web.send_keys('login/password', '123456')
web.click('login/loginbtn')
```

---

### BaseAutoHttp

HTTP 接口自动化基础类，封装 requests.Session。

**构造方法**:

```python
BaseAutoHttp(yaml_name)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| yaml_name | str | YAML 接口定义文件名（不含扩展名） |

**属性**:

| 属性名 | 类型 | 说明 |
|--------|------|------|
| session | requests.Session | 请求会话对象 |
| duration | int | 请求超时时间（秒） |

**核心方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| request_base(apiName, change_data=None, **kwargs) | apiName: str, change_data: dict | requests.Response | 发送接口请求 |

**使用示例**:

```python
from testFrameWork.Base.baseAutoHttp import BaseAutoHttp

api = BaseAutoHttp('接口元素信息-登录')
response = api.request_base('login_api', {'username': 'admin', 'password': '123456'})
print(response.status_code)
print(response.json())
```

---

### BaseAutoClient

客户端自动化基础类，封装 pyautogui 操作。

**构造方法**:

```python
BaseGuiAutoClient()
```

**属性**:

| 属性名 | 类型 | 说明 |
|--------|------|------|
| duration | float | 操作间隔时间（秒） |
| interval | float | 输入间隔时间（秒） |
| minSearchTime | float | 图片最小搜索时间（秒） |
| confidence | float | 图片匹配置信度（0-1） |
| grayscale | bool | 是否使用灰度匹配 |

**核心方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| isexist(ele, serchTime=None) | ele: str, serchTime: float | tuple/None | 检查图片是否存在 |
| click_picture(ele, clicks=1, button='left', is_click=True) | ele: str | None | 点击图片 |
| rel_click_picture(ele, rel_x=0, rel_y=0, clicks=1, button='left', is_click=True) | ele: str, rel_x: int, rel_y: int | None | 相对位置点击图片 |
| abs_click(abs_x=None, abs_y=None, clicks=1, button='left') | abs_x: int, abs_y: int | None | 绝对位置点击 |
| rel_click(rel_x=0, rel_y=0, clicks=1, button='left') | rel_x: int, rel_y: int | None | 相对位置点击 |
| moveTo(pos_x, pos_y, rel=False) | pos_x: int, pos_y: int | None | 移动鼠标 |
| dragTo(pos_x, pos_y, button='left', rel=False) | pos_x: int, pos_y: int | None | 拖拽鼠标 |
| scroll(amount_to_scroll, moveToX=None, moveToY=None, direction='up') | amount_to_scroll: int | None | 滚轮滚动 |
| type(*args) | args: str | None | 键盘输入 |
| input_string(text, clear=False) | text: str | None | 输入字符串（支持中文） |
| press(key) | key: str | None | 按单个键 |
| hotkey(*keys) | keys: str | None | 按组合键 |
| screenshot(name, type) | name: str, type: str | None | 屏幕截图 |

**使用示例**:

```python
from testFrameWork.Base.baseAutoClient import BaseGuiAutoClient

gui = BaseGuiAutoClient()
gui.click_picture('login_button.png')
gui.type('admin')
gui.hotkey('tab')
gui.type('123456')
gui.hotkey('enter')
```

---

### BaseLogger

日志配置类，封装 logging 模块。

**构造方法**:

```python
BaseLogger(name)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| name | str | 日志名称（通常为文件名） |

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| get_logger() | 无 | logging.Logger | 获取日志记录器 |

**使用示例**:

```python
from testFrameWork.Base.baseLogger import BaseLogger

logger = BaseLogger('my_module.py').get_logger()
logger.info('信息日志')
logger.error('错误日志')
```

---

### BaseUtils

工具函数集合。

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| read_config_ini(file_path) | file_path: str | dict | 读取 INI 配置文件 |
| file_all_dele(file_path) | file_path: str | None | 删除目录下所有文件 |

**使用示例**:

```python
from testFrameWork.Base.baseUtils import read_config_ini, file_all_dele

config = read_config_ini('Config/配置文件.ini')
file_all_dele('Reports/ALLURE/Result')
```

---

### BaseYaml

YAML 文件读写工具。

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| read_yaml(file_path) | file_path: str | dict/list | 读取 YAML 文件 |
| write_yaml(file_path, data) | file_path: str, data: dict/list | None | 写入 YAML 文件 |

**使用示例**:

```python
from testFrameWork.Base.baseYaml import read_yaml, write_yaml

data = read_yaml('data.yaml')
write_yaml('output.yaml', data)
```

---

### BaseExcel

Excel 数据读取工具。

**构造方法**:

```python
ExcelRead(file_path)
```

| 参数 | 类型 | 说明 |
|------|------|------|
| file_path | str | Excel 文件路径 |

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| dict_data() | 无 | list[dict] | 读取 Excel 数据为字典列表 |

**使用示例**:

```python
from testFrameWork.Base.baseExcel import ExcelRead

excel = ExcelRead('test_data.xlsx')
data = excel.dict_data()
```

---

### BaseSendEmail

邮件发送工具。

**构造方法**:

```python
HandleEmail()
```

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| send_public_email(text, filetype) | text: str, filetype: str | None | 发送邮件（带附件） |

**使用示例**:

```python
from testFrameWork.Base.baseSendEmail import HandleEmail

email = HandleEmail()
email.send_public_email(text='测试报告', filetype='HTML')
```

---

## ExtTools 模块

### dbbase

数据库操作工具，支持 MySQL。

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| execute(sql) | sql: str | None | 执行 SQL 语句 |
| query(sql) | sql: str | list | 查询数据 |

### shellbase

Shell 命令执行工具。

**方法**:

| 方法名 | 参数 | 返回值 | 说明 |
|--------|------|--------|------|
| execute_command(cmd) | cmd: str | str | 执行 Shell 命令 |