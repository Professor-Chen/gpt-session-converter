# GPT Session 转换器

纯前端本地解析工具，用来把 ChatGPT Web session 或 Codex OAuth JSON 转换成中转站可导入的 JSON 格式。

页面主标题为「GPT Session 转换器 · 本地解析」。所有解析和转换都在浏览器本地完成，不上传 token，不写入本地存储。

## 支持格式

- `sub2api`
- `CPA`
- `Cockpit`
- `9router`
- `二验json修正`

## 使用方式

1. 在浏览器登录 ChatGPT。
2. 打开 `https://chatgpt.com/api/auth/session`。
3. 复制页面显示的整段 JSON，粘贴到输入框；也可以上传一个或多个 JSON 文件。
4. 点击右侧格式按钮选择要导出的格式。
5. 使用「复制输出」或「下载 JSON」保存转换结果。

选择「二验json修正」时，需要先粘贴或上传 session，再额外上传一个带有 `refresh_token` 和 `access_token` 的 JSON 文件。页面会保留上传 JSON 的原结构，只替换其中的 access token。

## 安全提醒

session JSON 通常包含 `accessToken` 和 `sessionToken`，等同敏感登录凭证，不要发给别人。

本工具只在浏览器本地解析：

- 浏览器本地解析
- 不上传 token
- 不写入存储

## 本地运行

可以直接打开：

```text
docs/index.html
```

也可以用本地静态服务运行：

```bash
cd docs
python3 -m http.server 8000
```

然后访问：

```text
http://127.0.0.1:8000/
```

## 许可

本项目基于 MIT 许可的开源代码修改。发布或分发时请保留仓库中的 `LICENSE` 文件。
