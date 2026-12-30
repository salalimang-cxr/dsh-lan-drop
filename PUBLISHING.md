# LanDrop npm 发布说明

本压缩包里的工程包名是 `dsh-lan-drop`，首个公开发布版本是 `0.0.1`。
发布 npm 不需要登录 GitHub。

## 压缩包内容

- 工程源码、测试和 README（根目录下的 `package.json`）
- `.git/`：本地 Git 历史（当前没有远端，GitHub 以后再说）
- `release/dsh-lan-drop-0.0.5.tgz`：已经用 `npm pack` 生成好的发布包
- 本说明

## 在新电脑发布

需要 Node.js 24 或更新版本，并确保 `node`、`npm` 可在终端中使用。

1. 解压整个压缩包，在终端进入含 `package.json` 的工程目录。
2. 如果还没有 npm 账号，先在 https://www.npmjs.com/signup 注册并完成邮箱 OTP。
3. 登录 npm 命令行（会打开网页；在浏览器中完成登录/邮箱验证码）：

   ```sh
   npm login --auth-type=web
   npm whoami
   ```

4. 更新版本说明：同步修改 `package.json` 和 `package-lock.json` 的版本号，并在 `CHANGELOG.md` 顶部添加本次版本号、日期和改动内容（按“新增 / 改进 / 修复”归类）。

5. 运行测试和打包预检：

   ```sh
   npm test
   npm pack --dry-run
   ```

6. 发布（未加 scope 的包默认公开；如果页面要求 OTP，按提示输入）：

   ```sh
   npm publish --access public
   ```

   也可以直接发布压缩包里已构建的 tarball：

   ```sh
   npm publish release/dsh-lan-drop-0.0.5.tgz --access public
   ```

7. 核对 npm registry 上的真实版本和 tarball 是否可下载：

   ```sh
   npm view dsh-lan-drop version
   npm view dsh-lan-drop@0.0.5 dist.tarball
   ```

   第一条应输出 `0.0.5`。刚发布的包在 registry/镜像上偶尔需要几分钟才能读到，稍等后重试。

8. 发布成功后，在 DSH 里安装指定版本（如果镜像还没同步，换官方源或稍等）：

   ```sh
   dsh plugin --profile desktop add dsh-lan-drop@0.0.5
   ```

   也可以在 DSH 的插件管理界面搜索 `dsh-lan-drop`。发布满 24 小时前，不带版本号的安装可能解析不到刚发布的版本，所以这里明确写 `@0.0.5`。

## 发布前检查

- `package.json` 的 `name` 是 `dsh-lan-drop`，`version` 是 `0.0.5`，没有 `private: true`
- `dsh.bundle.patch` 指向 `./cordis.patch.yml`，patch 内使用包名 `dsh-lan-drop`
- `files` 白名单确保项目根目录的 `release/` 和 `PUBLISHING.md` 不会被打进 npm 包
- 确认 npm 上这个包名还属于你：`npm view dsh-lan-drop owner`（首次发布会 404）

## 以后补 GitHub 和插件市场（可选）

1. 在 GitHub 创建一个公开空仓库 `dsh-lan-drop`（不要勾选初始化 README），然后在本工程目录运行：

   ```sh
   git remote add origin https://github.com/<你的GitHub用户名>/dsh-lan-drop.git
   git push -u origin main
   ```

2. 在仓库页面添加 topic：`dsh-plugin`。
3. 把 `repository`、`homepage`、`bugs` 写回 `package.json` 后发布新补丁版本（例如 `0.0.2`）。
4. 仓库创建满 1 天后，按
   https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md
   向精选列表提 PR，添加 `data/plugins/<owner>__dsh-lan-drop.yml`，分类可用 `tools`，然后运行其 README 生成脚本。
   dsh-market 和 DSH Discover 的插件目录以该列表为来源，不需要再往 dsh-market 仓库重复提交。
