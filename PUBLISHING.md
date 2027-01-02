# LanDrop 发布说明

`dsh-lan-drop` 同时发布到 npm 和 GitHub：

- npm：https://www.npmjs.com/package/dsh-lan-drop
- GitHub：https://github.com/salalimang-cxr/dsh-lan-drop

npm 的 `latest`、GitHub 的标签与 Release 使用同一个版本号，并按“上次已发布版本 + 1”递增。当前发布版本是 `0.0.7`，上一发布版本是 `0.0.6`。

## 发布内容

- GitHub 仓库：完整源码、测试、单独的前端源码目录和本说明。
- GitHub Release：附上 `release/dsh-lan-drop-0.0.7.tgz` 和对应的 `.sha256` 文件。
- npm：从同一份 `release/dsh-lan-drop-0.0.7.tgz` 发布，包内包含构建好的 `client.js`、`lib`、语言文件和 README。
- `release/`、`PUBLISHING.md` 不进入 npm 包，`node_modules/` 不进入 Git 仓库。

## 发布新版本

1. 先确认 npm 和 GitHub 上最后发布的版本，再把 `package.json`、`package-lock.json` 更新为下一个版本号，并同步修改 `CHANGELOG.md`、README 和这里的示例版本号。不要发布已经存在的版本。
2. 运行格式、类型和完整测试检查，确认工作区没有无关改动：

   ```sh
   npm run format:check
   npm run typecheck
   npm test
   ```

3. 生成最终安装包并记录校验值：

   ```sh
   npm pack --pack-destination release --json
   Get-FileHash release/dsh-lan-drop-0.0.7.tgz -Algorithm SHA256
   ```

   把 SHA-256 写入 `release/dsh-lan-drop-0.0.7.tgz.sha256`。GitHub Release 和 npm 应使用这一份 tarball。

4. 提交并推送 GitHub，创建与版本对应的标签：

   ```sh
   git add -A
   git commit -m "Release dsh-lan-drop 0.0.7"
   git tag -a v0.0.7 -m "dsh-lan-drop 0.0.7"
   git push origin main
   git push origin v0.0.7
   ```

5. 在 GitHub 仓库创建 `v0.0.7` Release，上传第 3 步的 `.tgz` 和 `.tgz.sha256`，并把 `CHANGELOG.md` 中对应版本的说明写入 Release。
6. 发布到 npm。未加 scope 的包默认公开；如果 npm 要求 OTP，按提示完成验证：

   ```sh
   npm whoami
   npm publish release/dsh-lan-drop-0.0.7.tgz --access public
   ```

   也可以在工程目录运行 `npm publish --access public`，但必须先确认它重新构建出的 tarball 与 GitHub Release 附件一致。

7. 核对 npm registry 与 GitHub：

   ```sh
   npm view dsh-lan-drop version dist-tags dist.tarball dist.integrity
   npm view dsh-lan-drop@0.0.7 version
   ```

   确认 `latest` 和 `0.0.7` 指向新版本、tarball 可下载，并且 GitHub 的 `v0.0.7` 标签和 Release 都已出现。刚发布的包在镜像上偶尔需要几分钟才能读到。

8. 验证安装。发布满 24 小时前，指定版本最稳妥：

   ```sh
   dsh plugin --profile desktop add dsh-lan-drop@0.0.7
   ```

   DSH 插件管理界面也可以直接搜索 `dsh-lan-drop`。

## 发布前检查

- 版本号是上次已发布版本加 1，且 npm 上尚不存在该版本。
- `package.json` 的 `name` 是 `dsh-lan-drop`，没有 `private: true`，`repository`、`homepage`、`bugs` 指向正确仓库。
- `dsh.bundle.patch` 指向 `./cordis.patch.yml`，patch 内使用包名 `dsh-lan-drop`。
- `files` 白名单确保 `release/` 和 `PUBLISHING.md` 不会被打进 npm 包。
- 工作区内没有令牌、本机状态文件或其他私密内容被提交或打包。

## 插件市场收录（可选）

仓库和 npm 均已公开后，可以按
https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md
向精选列表提 PR，添加 `data/plugins/salalimang-cxr__dsh-lan-drop.yml`，分类可用 `tools`，然后运行其 README 生成脚本。dsh-market 和 DSH Discover 的插件目录以该列表为来源。
