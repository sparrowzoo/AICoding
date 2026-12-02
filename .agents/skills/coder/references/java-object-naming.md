# Java 对象变量命名规范

<a id="java-object-naming"></a>
## 强制按声明的接口或类名命名单个对象

适用于 Java 技术设计、TRD 接口定义和代码示例、源码生成、正式代码、测试、重构与审查。TRD 和 coder 必须执行，不能等到编码完成后再处理，也不能将本规则当作可选风格建议。

- **单个对象的变量名直接使用声明的接口或类名，仅将首字母小写。** 其余字符的大小写保持与类型名一致，包括 `DAO`、`DTO` 等缩写。成员字段、构造参数、方法参数和局部对象变量均适用。例如 `CampaignDAO campaignDAO`、`ProjectDTO projectDTO`、`DictionaryFetcherRegistry dictionaryFetcherRegistry`。
- 依赖声明为接口时以该接口名为准。单个 `CampaignDAO` 的变量名使用 `campaignDAO`，禁止使用 `campaigns`、`campaign`、`dao` 或 `campaignDao`。
- 同一作用域确有多个同类型对象时，用明确用途加完整类型名区分，例如 `primaryCampaignDAO`、`archiveCampaignDAO`。真实集合和业务数据字段按其内容命名。JSON、数据库或其他对外字段名服从已确认的契约。
- 重命名时同步构造参数、赋值、调用点、测试和按名称注入的引用，核对依赖注入行为保持一致；不只修改字段声明而漏掉使用处。
- **TRD 和 coder 交付前必须检查本次范围内的上述声明与引用。** TRD 检查接口定义、依赖字段、示例和设计源码；coder 检查正式代码、测试及相关调用方。不符合项在已授权范围内修正，未解决的项明确报告为不符合，不得声称规范检查通过。仅规则或文档变更检查内容与链接；源码变更执行必要编译和受影响验证，不把未执行的检查写成通过。

正确示例（字段声明片段，类型按项目实际包通过 import 引用）：

```java
private final CampaignDAO campaignDAO;
```
