window.__ModuleLoader__.load({
  id: 'dsh-lan-drop',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const PANEL_ID = 'lan-drop'
    const NS = 'lan-drop'
    const API_PREFIX = '/__lan-drop'
    const AVATAR_CHOICES = ['🐼', '🦊', '🐱', '🐶', '🐸', '🐨', '🐯', '🐰', '🐹', '🐧', '🐙', '🐳', '🦄', '🐝', '🌙', '⭐', '🚀', '🍀']
    const AVATAR_IMAGE_MAX_CHARS = 24000

    const EN = {
      'nav.title': 'LAN Drop',
      'nav.pendingBadge': '{count} waiting for approval',
      'nav.setupRequired': 'Local network permission is required',
      'notice.incoming': 'New message from {name}',
      'notice.open': 'Open LAN Drop',
      'notice.unknownSender': 'Unknown device',
      'common.cancel': 'Cancel',
      'common.copy': 'Copy',
      'common.copied': 'Text copied to clipboard.',
      'common.copyFailed': 'Copy failed. Select the text and copy it manually.',
      'common.copyPath': 'Copy path',
      'common.pathCopied': 'Path copied to clipboard.',
      'common.retry': 'Try again',
      'common.dismiss': 'Dismiss',
      'common.loading': 'Connecting to the local transfer service…',
      'common.working': 'Working…',
      'common.connectionError': 'Cannot reach the local transfer service: {error}',
      'common.unknownError': 'Something went wrong. Please try again.',
      'page.kicker': 'DSH · LOCAL TRANSFER',
      'page.title': 'LAN Drop',
      'page.subtitle': 'Send text and files directly to other DSH devices on your local network.',
      'page.footer': 'Use on a trusted local network only. Content travels over plain HTTP on your LAN, never through the cloud. Transfer history lasts until DSH restarts.',
      'status.deviceTitle': 'This device',
      'status.local': 'THIS DEVICE',
      'status.online': 'Online and discoverable',
      'status.onlineReceiveOnly': 'Ready to receive; discovery is off',
      'status.degraded': 'Partially available',
      'status.offline': 'Unavailable',
      'status.rename': 'Set nickname',
      'status.renameLabel': 'Device nickname',
      'status.saveName': 'Save nickname',
      'status.addresses': 'LAN address',
      'status.noAddresses': 'No LAN IPv4 address found',
      'status.port': 'TCP port {port}',
      'status.downloadDir': 'Files are saved to',
      'status.nameUpdated': 'Device nickname updated.',
      'avatar.change': 'Change avatar',
      'avatar.choose': 'Choose an avatar',
      'avatar.chooseAria': 'Use avatar {emoji}',
      'avatar.initials': 'Use initials',
      'avatar.updated': 'Avatar updated.',
      'avatar.uploadImage': 'Upload image',
      'avatar.uploadHint': 'PNG, JPEG, or WebP · cropped to a square thumbnail',
      'avatar.cropTitle': 'Crop avatar',
      'avatar.cropHint': 'Drag the crop frame to reposition it, or drag a corner handle to resize it.',
      'avatar.cropPreview': 'Avatar crop preview',
      'avatar.resetCrop': 'Reset crop',
      'avatar.saveAvatar': 'Save avatar',
      'avatar.storageHint': 'Nickname and avatar are stored in DSH and restored after a reinstall or update.',
      'warn.fatal': 'LAN Drop could not start: {error}',
      'warn.http.portInUse': 'The transfer port {port} is already in use. Close the program using it or change “port” in the plugin configuration.',
      'warn.http.portForbidden': 'Cannot listen on port {port}. Check permissions and firewall rules.',
      'warn.http.listenFailed': 'The receiving service could not start: {error}',
      'warn.http.down': 'The receiving service is not running, so incoming transfers are unavailable.',
      'warn.discovery.portInUse': 'The discovery port {port} is already in use. Close the program using it or change “udpPort” in the plugin configuration.',
      'warn.discovery.portForbidden': 'Cannot listen for discovery on UDP port {port}. Check permissions and firewall rules.',
      'warn.discovery.listenFailed': 'Device discovery could not start: {error}',
      'warn.discovery.down': 'Device discovery is not running, so nearby devices cannot be found automatically.',
      'warn.discovery.runtime': 'A discovery socket reported an error: {error}',
      'nearby.title': 'Nearby devices',
      'nearby.count': '{count} online',
      'nearby.refresh': 'Search again',
      'nearby.searching': 'Searching…',
      'nearby.searchSent': 'Search request sent to the local network.',
      'nearby.emptyTitle': 'No devices found yet',
      'nearby.emptyBody': 'Make sure the other computer is on the same LAN and has LAN Drop open in DSH too. If the system firewall asks, allow access on private networks.',
      'nearby.discoveryOffTitle': 'Automatic discovery is off',
      'nearby.discoveryOffShort': 'Automatic discovery is off.',
      'nearby.discoveryOff': 'Automatic device discovery is disabled in the plugin configuration. Nearby devices cannot be listed or searched from here.',
      'nearby.chooseHint': 'Choose a device above as the recipient.',
      'nearby.selected': 'Sending to {name}',
      'nearby.selectAria': 'Send to {name}',
      'nearby.recentTransfer': 'Recent transfer',
      'send.title': 'Send',
      'send.tabText': 'Text',
      'send.tabFile': 'File',
      'send.textLabel': 'Message',
      'send.textPlaceholder': 'Type the text you want to send…',
      'send.textHint': 'The text appears in their inbox after they approve it. Ctrl/⌘ + Enter sends.',
      'send.textAction': 'Send text',
      'send.textEmpty': 'Enter some text first.',
      'send.tooLong': 'The text exceeds the {max} character limit.',
      'send.fileTitle': 'Choose or drop a file here',
      'send.fileHint': 'One file at a time. Large files are streamed, not loaded into memory.',
      'send.changeFile': 'Choose a different file',
      'send.removeFile': 'Remove file',
      'send.fileAction': 'Send file',
      'send.fileTooLarge': 'This file exceeds the {limit} limit.',
      'send.working': 'Preparing on this device…',
      'send.offerSent': 'Request sent to {name}. Waiting for approval.',
      'send.noFile': 'Choose a file first.',
      'send.noPeer': 'Choose a nearby device first.',
      'send.unsupported': 'The local transfer service is not ready to send.',
      'inbox.pendingTitle': 'Pending',
      'inbox.pendingEmpty': 'Nothing is waiting for approval.',
      'inbox.pendingCount': '{count} awaiting approval',
      'inbox.from': 'From {name}',
      'inbox.textKind': 'Text',
      'inbox.fileKind': 'File',
      'inbox.expires': 'Expires in about {seconds}s',
      'inbox.accept': 'Accept',
      'inbox.decline': 'Decline',
      'inbox.accepting': 'Accepting…',
      'inbox.acceptedText': 'Text from {name} was added to your inbox.',
      'inbox.acceptedFile': 'Accepted {name}’s file. Waiting for the sender to start the upload.',
      'inbox.declined': 'Declined {name}’s request.',
      'inbox.activeTitle': 'Receiving',
      'inbox.waitingUpload': 'Accepted. Waiting for the sender to start the transfer…',
      'inbox.receiving': 'Receiving {progress}%',
      'inbox.failuresTitle': 'Interrupted',
      'inbox.failureMeta': 'From {name}: {error}',
      'inbox.noticesTitle': 'Recent updates',
      'inbox.notice.canceled': '{name} canceled the request for {item}.',
      'inbox.notice.expired': 'The request from {name} for {item} expired.',
      'inbox.receivedTitle': 'Received',
      'inbox.receivedEmpty': 'Texts and files you receive will appear here.',
      'inbox.copyText': 'Copy text',
      'inbox.copyPath': 'Copy saved path',
      'inbox.revealFile': 'Open file location',
      'inbox.revealing': 'Opening…',
      'inbox.revealOpened': 'Opened the file location.',
      'outbox.title': 'Sent',
      'outbox.empty': 'Nothing sent yet.',
      'outbox.to': 'To {name}',
      'outbox.preparing': 'Preparing file on this device… {progress}%',
      'outbox.waiting': 'Waiting for the recipient to approve…',
      'outbox.uploading': 'Sending… {progress}%',
      'outbox.sent': 'Delivered',
      'outbox.declined': 'Declined by the recipient',
      'outbox.failed': 'Failed: {error}',
      'outbox.canceled': 'Canceled',
      'outbox.expired': 'Not approved before the request expired',
      'outbox.cancel': 'Cancel waiting request',
      'outbox.canceledToast': 'Waiting request canceled.',
      'access.eyebrow': 'FIRST-TIME SETUP',
      'access.checkingTitle': 'Checking local network access…',
      'access.checkingBody': 'Checking whether the operating system allows DeepSeek Harness to receive local network connections.',
      'access.winBlockedTitle': 'Allow inbound connections in Windows Firewall',
      'access.winBlockedBody': 'Windows Firewall has an inbound block rule for DeepSeek Harness. Other devices may still discover this PC over UDP, but they cannot connect to TCP 53319 to send anything.',
      'access.winMissingTitle': 'Windows Firewall has not allowed LAN Drop yet',
      'access.winMissingBody': 'Other devices may see this PC, but inbound connections to TCP 53319 are not allowed. Allow DeepSeek Harness through Windows Firewall before sending or receiving.',
      'access.winUnknownTitle': 'Confirm Windows Firewall allows DSH',
      'access.winUnknownBody': 'LAN Drop could not read the Windows Firewall state. Allow DeepSeek Harness to receive TCP/UDP 53319 inbound connections, or use the automatic repair prompt.',
      'access.winStepAuto': 'Choose “Allow automatically”, then select Yes in the Windows UAC prompt.',
      'access.winStepManual': 'Or allow DeepSeek Harness on Private and Public networks in Windows Security → Firewall & network protection.',
      'access.winStepRecheck': 'After changing the firewall, choose “Check again”.',
      'access.macTitle': 'Allow macOS Local Network and incoming connections',
      'access.macBody': 'macOS requires your permission before DSH can discover devices and accept transfers. Allow Local Network access and accept any incoming-connection prompt from the firewall.',
      'access.macBlockedTitle': 'macOS Firewall is blocking all incoming connections',
      'access.macBlockedBody': 'Turn off “Block all incoming connections” or allow DeepSeek Harness in the macOS Firewall options, then check again.',
      'access.macUnknownTitle': 'Confirm macOS network permissions',
      'access.macUnknownBody': 'LAN Drop could not read the macOS firewall state. Allow DeepSeek Harness in Local Network privacy and in the firewall, then confirm below.',
      'access.macStepLocal': 'Open System Settings → Privacy & Security → Local Network and enable DeepSeek Harness.',
      'access.macStepFirewall': 'If the firewall is on, open Network → Firewall → Options and allow DeepSeek Harness to accept incoming connections.',
      'access.macStepConfirm': 'Return here, choose “I have allowed it”, then check again if needed.',
      'access.genericTitle': 'Allow LAN access before using LAN Drop',
      'access.genericBody': 'Allow inbound TCP/UDP 53319 and local network access for DeepSeek Harness in your system firewall and privacy settings.',
      'access.genericStep': 'After enabling access, choose “I have allowed it” to continue.',
      'access.autoFix': 'Allow automatically (admin)',
      'access.fixing': 'Waiting for administrator approval…',
      'access.openFirewall': 'Open firewall settings',
      'access.openLocalNetwork': 'Open Local Network settings',
      'access.checkAgain': 'Check again',
      'access.checking': 'Checking…',
      'access.iAllowed': 'I have allowed it',
      'access.iAcknowledged': 'Saving…',
      'access.openSettingsSent': 'Opened the system settings window.',
      'access.checkedOk': 'Local network access check passed.',
      'access.checkedPending': 'Access is still not allowed. Follow the steps above and check again.',
      'access.fixed': 'Windows Firewall now allows DeepSeek Harness on port 53319.',
      'access.acknowledgedToast': 'Permission confirmation saved.',
      'access.requiredShort': 'Complete the local network permission setup first.',
      'sr.pendingCount': '{count} requests waiting for approval.',
      'sr.newRequest': 'New request from {name}: {item}.',
      'sr.received': 'Received {item} from {name}.',
      'sr.receiveFailed': 'Receiving {name} failed: {error}',
      'sr.sent': 'Delivered to {name}: {item}.',
      'sr.declined': '{name} declined: {item}.',
      'sr.sendFailed': 'Sending {item} to {name} failed: {error}',
      'sr.expired': 'The request to {name} expired: {item}.',
      'errors.PEER_NOT_FOUND': 'That device is offline. Choose it again from Nearby devices.',
      'errors.PEER_UNREACHABLE': 'Could not reach that device. Check that both devices are on the same LAN and DSH is still running there.',
      'errors.PEER_REJECTED': 'The other device refused the request.',
      'errors.EMPTY_TEXT': 'Enter some text first.',
      'errors.TEXT_TOO_LONG': 'The text is too long. The limit is {max} characters.',
      'errors.FILE_TOO_LARGE': 'The file is too large. The limit is {limit}.',
      'errors.INVALID_NAME': 'Enter a nickname between 1 and 48 characters.',
      'errors.INCOMING_NOT_FOUND': 'That incoming request is no longer available.',
      'errors.INCOMING_EXPIRED': 'That request has expired. Ask the sender to send it again.',
      'errors.INCOMING_DECIDED': 'That request was already handled.',
      'errors.NOT_APPROVED': 'The recipient has not approved this file.',
      'errors.TRANSFER_ABORTED': 'The transfer was interrupted.',
      'errors.OFFER_EXPIRED': 'The sender’s request has expired. Ask them to send it again.',
      'errors.OFFER_CLOSED': 'The sender is no longer offering that transfer.',
      'errors.NOT_CANCELLABLE': 'The transfer has already started and cannot be canceled here.',
      'errors.BAD_TOKEN': 'That transfer could not be verified.',
      'errors.UPLOAD_EXPIRED': 'The acceptance window expired before the transfer started.',
      'errors.UPLOAD_DID_NOT_START': 'The sender did not start the upload in time.',
      'errors.UPLOAD_TIMEOUT': 'The upload timed out because the connection stopped making progress.',
      'errors.ORIGIN_DENIED': 'The request was blocked for security reasons.',
      'errors.TRANSFER_IN_PROGRESS': 'The transfer has already started.',
      'errors.HASH_MISMATCH': 'The received file failed its integrity check and was not saved.',
      'errors.SIZE_MISMATCH': 'The transfer size did not match and the file was not saved.',
      'errors.ACCESS_NOT_GRANTED': 'Complete the local network permission setup above before using LAN Drop.',
      'errors.ACCESS_ELEVATION_CANCELED': 'Administrator approval was canceled. Try again, or open firewall settings and allow DeepSeek Harness manually.',
      'errors.ACCESS_FIX_TIMEOUT': 'Timed out waiting for administrator approval. Try again or open firewall settings.',
      'errors.ACCESS_FIX_FAILED': 'Automatic firewall setup did not finish. Open firewall settings and allow DeepSeek Harness manually.',
      'errors.ACCESS_FIX_INCOMPLETE': 'The firewall check still fails. Confirm the allow rules are active, then check again.',
      'errors.ACCESS_UNSUPPORTED': 'Automatic permission setup is not available on this system. Allow LAN access manually.',
      'errors.ACCESS_OPEN_FAILED': 'Could not open system settings. Open them manually.',
      'errors.ACCESS_AUTO_CHECKED': 'Windows firewall access is detected automatically. Use Check again instead.',
      'errors.INVALID_AVATAR': 'Choose one of the built-in avatars.',
      'errors.INVALID_AVATAR_IMAGE': 'That image cannot be used. Choose a PNG, JPEG, or WebP image.',
      'errors.AVATAR_IMAGE_TOO_LARGE': 'That avatar is still too large after compression. Choose a smaller image.',
      'errors.FILE_NOT_FOUND': 'That received file is no longer in the inbox list.',
      'errors.FILE_MISSING': 'The received file is no longer at its saved location. It may have been moved or deleted.',
      'errors.FILE_LOCATION_DENIED': 'That file is outside the configured download directory and was not opened.',
      'errors.REVEAL_FAILED': 'Could not open the file location. Use Copy path to find it manually.',
      'errors.REVEAL_UNSUPPORTED': 'Opening the file location is not supported on this system. Use Copy path instead.',
    }

    const ZH = {
      'nav.title': '局域网快传',
      'nav.pendingBadge': '{count} 项待接收',
      'nav.setupRequired': '需要完成局域网权限设置',
      'notice.incoming': '来自 {name} 的新消息',
      'notice.open': '打开局域网快传',
      'notice.unknownSender': '未知设备',
      'common.cancel': '取消',
      'common.copy': '复制',
      'common.copied': '文本已复制到剪贴板。',
      'common.copyFailed': '复制失败，请手动选择文本后复制。',
      'common.copyPath': '复制路径',
      'common.pathCopied': '路径已复制到剪贴板。',
      'common.retry': '重试',
      'common.dismiss': '关闭提示',
      'common.loading': '正在连接本机快传服务…',
      'common.working': '正在处理…',
      'common.connectionError': '无法连接本机快传服务：{error}',
      'common.unknownError': '操作没有完成，请重试。',
      'page.kicker': 'DSH · 局域网互传',
      'page.title': '局域网快传',
      'page.subtitle': '在当前局域网内的 DSH 设备之间，直接发送文本和文件。',
      'page.footer': '仅在可信的局域网中使用：内容通过本机 HTTP 明文传输，不经过云端；传输记录只保留到 DSH 重启。',
      'status.deviceTitle': '本机',
      'status.local': '本机',
      'status.online': '在线，可被发现',
      'status.onlineReceiveOnly': '可接收，自动发现已关闭',
      'status.degraded': '部分服务未启动',
      'status.offline': '服务未启动',
      'status.rename': '设置昵称',
      'status.renameLabel': '本机昵称',
      'status.saveName': '保存昵称',
      'status.addresses': '局域网地址',
      'status.noAddresses': '未检测到局域网 IPv4 地址',
      'status.port': 'TCP 端口 {port}',
      'status.downloadDir': '文件保存到',
      'status.nameUpdated': '昵称已更新。',
      'avatar.change': '更换头像',
      'avatar.choose': '选择头像',
      'avatar.chooseAria': '选择头像 {emoji}',
      'avatar.initials': '使用首字母',
      'avatar.updated': '头像已更新。',
      'avatar.uploadImage': '上传图片',
      'avatar.uploadHint': '支持 PNG、JPEG、WebP，会裁成方形缩略图',
      'avatar.cropTitle': '裁剪头像',
      'avatar.cropHint': '拖动裁剪框调整位置，拖动四角手柄缩放裁剪范围。',
      'avatar.cropPreview': '头像裁剪预览',
      'avatar.resetCrop': '重置裁剪',
      'avatar.saveAvatar': '保存头像',
      'avatar.storageHint': '昵称和头像保存在 DSH 中，卸载重装或更新后可恢复。',
      'warn.fatal': '局域网快传无法启动：{error}',
      'warn.http.portInUse': '传输端口 {port} 已被占用。请关闭占用该端口的程序，或在插件配置中修改 “port”。',
      'warn.http.portForbidden': '无法监听端口 {port}，请检查权限与防火墙设置。',
      'warn.http.listenFailed': '接收服务未能启动：{error}',
      'warn.http.down': '接收服务没有运行，当前无法接收内容。',
      'warn.discovery.portInUse': '设备发现端口 {port} 已被占用。请关闭占用该端口的程序，或在插件配置中修改 “udpPort”。',
      'warn.discovery.portForbidden': '无法监听 UDP 发现端口 {port}，请检查权限与防火墙设置。',
      'warn.discovery.listenFailed': '设备发现未能启动：{error}',
      'warn.discovery.down': '设备发现没有运行，暂时无法自动找到附近设备。',
      'warn.discovery.runtime': '设备发现套接字报告错误：{error}',
      'nearby.title': '附近设备',
      'nearby.count': '{count} 台在线',
      'nearby.refresh': '重新搜索',
      'nearby.searching': '正在搜索…',
      'nearby.searchSent': '已向局域网发送搜索请求。',
      'nearby.emptyTitle': '还没有发现设备',
      'nearby.emptyBody': '请确认另一台电脑也在同一局域网，并在它的 DSH 中打开「局域网快传」。如果系统防火墙询问，请允许专用网络访问。',
      'nearby.discoveryOffTitle': '自动设备发现已关闭',
      'nearby.discoveryOffShort': '自动设备发现已关闭。',
      'nearby.discoveryOff': '插件配置已关闭自动设备发现，因此这里无法列出或搜索附近设备。',
      'nearby.chooseHint': '请在上方选择一台设备作为接收方。',
      'nearby.selected': '准备发送给 {name}',
      'nearby.selectAria': '选择 {name} 作为接收方',
      'nearby.recentTransfer': '最近传输',
      'send.title': '发送',
      'send.tabText': '文本',
      'send.tabFile': '文件',
      'send.textLabel': '要发送的文本',
      'send.textPlaceholder': '输入要发送的文本…',
      'send.textHint': '对方确认接收后，文本会出现在对方的收件箱里。Ctrl/⌘ + Enter 发送。',
      'send.textAction': '发送文本',
      'send.textEmpty': '先输入要发送的文本。',
      'send.tooLong': '文本超过 {max} 个字符的上限。',
      'send.fileTitle': '选择文件，或把文件拖到这里',
      'send.fileHint': '一次发送一个文件；大文件边读边传，不会整块读入内存。',
      'send.changeFile': '更换文件',
      'send.removeFile': '移除文件',
      'send.fileAction': '发送文件',
      'send.fileTooLarge': '这个文件超过 {limit} 的大小上限。',
      'send.working': '正在交给本机处理…',
      'send.offerSent': '已向 {name} 发出请求，等待对方确认。',
      'send.noFile': '先选择一个文件。',
      'send.noPeer': '请先选择一台附近设备。',
      'send.unsupported': '本机快传服务尚未就绪，暂时不能发送。',
      'inbox.pendingTitle': '待接收',
      'inbox.pendingEmpty': '暂时没有待确认的内容。',
      'inbox.pendingCount': '{count} 项待确认',
      'inbox.from': '来自 {name}',
      'inbox.textKind': '文本',
      'inbox.fileKind': '文件',
      'inbox.expires': '约 {seconds} 秒后失效',
      'inbox.accept': '接收',
      'inbox.decline': '拒绝',
      'inbox.accepting': '正在接收…',
      'inbox.acceptedText': '已接收 {name} 的文本，并放入收件箱。',
      'inbox.acceptedFile': '已同意接收 {name} 的文件，正在等待对方开始传输。',
      'inbox.declined': '已拒绝 {name} 的请求。',
      'inbox.activeTitle': '正在接收',
      'inbox.waitingUpload': '已同意，等待对方开始传输…',
      'inbox.receiving': '正在接收 {progress}%',
      'inbox.failuresTitle': '接收中断',
      'inbox.failureMeta': '来自 {name}：{error}',
      'inbox.noticesTitle': '最近通知',
      'inbox.notice.canceled': '{name} 已取消发送「{item}」。',
      'inbox.notice.expired': '{name} 发来的「{item}」已过期。',
      'inbox.receivedTitle': '接收记录',
      'inbox.receivedEmpty': '接收到的文本和文件会出现在这里。',
      'inbox.copyText': '复制文本',
      'inbox.copyPath': '复制保存路径',
      'inbox.revealFile': '打开所在位置',
      'inbox.revealing': '正在打开…',
      'inbox.revealOpened': '已打开文件所在位置。',
      'outbox.title': '发送记录',
      'outbox.empty': '还没有发送记录。',
      'outbox.to': '发给 {name}',
      'outbox.preparing': '正在本机准备文件… {progress}%',
      'outbox.waiting': '等待对方确认…',
      'outbox.uploading': '正在传输… {progress}%',
      'outbox.sent': '已送达',
      'outbox.declined': '对方已拒绝',
      'outbox.failed': '发送失败：{error}',
      'outbox.canceled': '已取消',
      'outbox.expired': '对方未在有效期内确认',
      'outbox.cancel': '取消等待',
      'outbox.canceledToast': '已取消等待中的请求。',
      'access.eyebrow': '首次使用设置',
      'access.checkingTitle': '正在检查局域网访问权限…',
      'access.checkingBody': '正在检查操作系统是否允许 DeepSeek Harness 接收局域网连接。',
      'access.winBlockedTitle': '需要在 Windows 防火墙中允许入站连接',
      'access.winBlockedBody': 'Windows 防火墙里有针对 DeepSeek Harness 的入站阻止规则。其他设备可能仍能通过 UDP 发现本机，但无法连接 TCP 53319，也就不能发送内容。',
      'access.winMissingTitle': 'Windows 防火墙尚未放行局域网快传',
      'access.winMissingBody': '其他设备可能看得到本机，但 TCP 53319 的入站连接尚未被允许。请先允许 DeepSeek Harness 通过 Windows 防火墙，再发送或接收。',
      'access.winUnknownTitle': '请确认 Windows 防火墙已允许 DSH',
      'access.winUnknownBody': '局域网快传无法读取 Windows 防火墙状态。请允许 DeepSeek Harness 接收 TCP/UDP 53319 入站连接，或使用自动修复。',
      'access.winStepAuto': '点击「自动放行（管理员）」，在 Windows UAC 窗口选择「是」。',
      'access.winStepManual': '或者在「Windows 安全中心 → 防火墙和网络保护」中允许 DeepSeek Harness 通过专用和公用网络。',
      'access.winStepRecheck': '修改防火墙后，点击「重新检查」。',
      'access.macTitle': '允许 macOS 本地网络与入站连接',
      'access.macBody': 'macOS 要求你先授权，DSH 才能发现设备并接收传输。请允许访问本地网络，并在防火墙询问时允许传入连接。',
      'access.macBlockedTitle': 'macOS 防火墙正在阻止所有入站连接',
      'access.macBlockedBody': '请关闭「阻止所有传入连接」，或在 macOS 防火墙选项中允许 DeepSeek Harness，然后重新检查。',
      'access.macUnknownTitle': '请确认 macOS 的网络权限',
      'access.macUnknownBody': '局域网快传无法读取 macOS 防火墙状态。请先在「本地网络」隐私权限和防火墙中允许 DeepSeek Harness，再在下方确认。',
      'access.macStepLocal': '打开「系统设置 → 隐私与安全性 → 本地网络」，启用 DeepSeek Harness。',
      'access.macStepFirewall': '如果已开启防火墙，打开「网络 → 防火墙 → 选项」，允许 DeepSeek Harness 接收传入连接。',
      'access.macStepConfirm': '回到这里点击「我已允许」，必要时再点「重新检查」。',
      'access.genericTitle': '使用局域网快传前，请先允许局域网访问',
      'access.genericBody': '请在系统防火墙和隐私设置中，允许 DeepSeek Harness 的 TCP/UDP 53319 入站连接及本地网络访问。',
      'access.genericStep': '开启后点击「我已允许」继续。',
      'access.autoFix': '自动放行（管理员）',
      'access.fixing': '等待管理员授权…',
      'access.openFirewall': '打开防火墙设置',
      'access.openLocalNetwork': '打开本地网络设置',
      'access.checkAgain': '重新检查',
      'access.checking': '正在检查…',
      'access.iAllowed': '我已允许',
      'access.iAcknowledged': '正在保存…',
      'access.openSettingsSent': '已打开系统设置窗口。',
      'access.checkedOk': '局域网访问检查已通过。',
      'access.checkedPending': '仍未获得访问权限，请按上面的步骤设置后再检查。',
      'access.fixed': 'Windows 防火墙已允许 DeepSeek Harness 使用 53319 端口。',
      'access.acknowledgedToast': '权限确认已保存。',
      'access.requiredShort': '请先完成上方的局域网权限设置。',
      'sr.pendingCount': '有 {count} 项请求等待确认。',
      'sr.newRequest': '收到来自 {name} 的新请求：{item}。',
      'sr.received': '已收到 {name} 发来的{item}。',
      'sr.receiveFailed': '接收 {name} 失败：{error}',
      'sr.sent': '已送达 {name}：{item}。',
      'sr.declined': '{name} 已拒绝：{item}。',
      'sr.sendFailed': '发送 {item} 给 {name} 失败：{error}',
      'sr.expired': '发给 {name} 的请求已过期：{item}。',
      'errors.PEER_NOT_FOUND': '这台设备已离线，请重新从「附近设备」中选择。',
      'errors.PEER_UNREACHABLE': '无法连接对方设备。请确认双方在同一局域网，并且对方仍在运行 DSH。',
      'errors.PEER_REJECTED': '对方设备拒绝了这次请求。',
      'errors.EMPTY_TEXT': '请先输入要发送的文本。',
      'errors.TEXT_TOO_LONG': '文本太长，最多 {max} 个字符。',
      'errors.FILE_TOO_LARGE': '文件太大，当前上限为 {limit}。',
      'errors.INVALID_NAME': '请输入 1 到 48 个字符的昵称。',
      'errors.INCOMING_NOT_FOUND': '这条待接收请求已不存在。',
      'errors.INCOMING_EXPIRED': '这条请求已过期，请让发送方重新发送。',
      'errors.INCOMING_DECIDED': '这条请求已经处理过了。',
      'errors.NOT_APPROVED': '接收方尚未同意这个文件。',
      'errors.TRANSFER_ABORTED': '传输已中断。',
      'errors.OFFER_EXPIRED': '发送方的请求已过期，请让对方重新发送。',
      'errors.OFFER_CLOSED': '发送方已经不再提供这次传输。',
      'errors.NOT_CANCELLABLE': '传输已经开始，不能在这里取消。',
      'errors.BAD_TOKEN': '无法验证这次传输。',
      'errors.UPLOAD_EXPIRED': '在传输开始前，接收确认已超时。',
      'errors.UPLOAD_DID_NOT_START': '发送方没有及时开始上传。',
      'errors.UPLOAD_TIMEOUT': '连接长时间没有进展，上传已超时。',
      'errors.ORIGIN_DENIED': '出于安全原因，这次请求已被阻止。',
      'errors.TRANSFER_IN_PROGRESS': '传输已经开始。',
      'errors.HASH_MISMATCH': '接收到的文件未通过完整性校验，未予保存。',
      'errors.SIZE_MISMATCH': '传输大小不一致，文件未予保存。',
      'errors.ACCESS_NOT_GRANTED': '请先完成上方的局域网访问权限设置，再使用局域网快传。',
      'errors.ACCESS_ELEVATION_CANCELED': '管理员授权已取消。可以重试，或打开防火墙设置手动允许 DeepSeek Harness。',
      'errors.ACCESS_FIX_TIMEOUT': '等待管理员授权超时。请重试或打开防火墙设置。',
      'errors.ACCESS_FIX_FAILED': '自动放行没有完成。请打开防火墙设置，手动允许 DeepSeek Harness。',
      'errors.ACCESS_FIX_INCOMPLETE': '防火墙检查仍未通过。请确认放行规则已生效后再检查。',
      'errors.ACCESS_UNSUPPORTED': '当前系统不支持自动放行，请手动允许局域网访问。',
      'errors.ACCESS_OPEN_FAILED': '无法打开系统设置，请手动打开。',
      'errors.ACCESS_AUTO_CHECKED': 'Windows 防火墙权限会自动检查，请点击「重新检查」。',
      'errors.INVALID_AVATAR': '请选择一个内置头像。',
      'errors.INVALID_AVATAR_IMAGE': '这张图片不能用作头像，请选择 PNG、JPEG 或 WebP 图片。',
      'errors.AVATAR_IMAGE_TOO_LARGE': '头像压缩后仍然太大，请换一张更小的图片。',
      'errors.FILE_NOT_FOUND': '收件箱里已找不到这个文件。',
      'errors.FILE_MISSING': '这个已接收的文件不在保存位置了，可能已被移动或删除。',
      'errors.FILE_LOCATION_DENIED': '这个文件不在配置的下载目录内，因此没有打开它。',
      'errors.REVEAL_FAILED': '无法打开文件所在位置，请用「复制路径」手动查找。',
      'errors.REVEAL_UNSUPPORTED': '当前系统不支持打开文件所在位置，请用「复制路径」手动查找。',
    }

    const ICONS = {
      transfer: [
        ['path', { d: 'M4 9h15' }],
        ['path', { d: 'm15 5 4 4-4 4' }],
        ['path', { d: 'M20 15H5' }],
        ['path', { d: 'm9 11-4 4 4 4' }],
      ],
      send: [
        ['path', { d: 'm22 2-7 20-4-9-9-4Z' }],
        ['path', { d: 'M22 2 11 13' }],
      ],
      text: [
        ['path', { d: 'M4 7V5h16v2' }],
        ['path', { d: 'M9 19h6' }],
        ['path', { d: 'M12 5v14' }],
      ],
      file: [
        ['path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z' }],
        ['path', { d: 'M14 2v6h6' }],
      ],
      upload: [
        ['path', { d: 'M12 16V4' }],
        ['path', { d: 'm7 9 5-5 5 5' }],
        ['path', { d: 'M20 16v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3' }],
      ],
      inbox: [
        ['rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }],
        ['path', { d: 'M3 13h5l1.5 3h5L16 13h5' }],
      ],
      refresh: [
        ['path', { d: 'M21 12a9 9 0 1 1-2.6-6.4' }],
        ['path', { d: 'M21 3v6h-6' }],
      ],
      check: [['path', { d: 'm5 12 4 4L19 6' }]],
      x: [['path', { d: 'm6 6 12 12M18 6 6 18' }]],
      edit: [
        ['path', { d: 'M12 20h9' }],
        ['path', { d: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z' }],
      ],
      copy: [
        ['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }],
        ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
      ],
      lock: [
        ['rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }],
        ['path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }],
      ],
      alert: [
        ['path', { d: 'M12 9v4' }],
        ['path', { d: 'M12 17h.01' }],
        ['path', { d: 'M10.3 3.7 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z' }],
      ],
      folder: [
        ['path', { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z' }],
      ],
      smile: [
        ['circle', { cx: 12, cy: 12, r: 9 }],
        ['path', { d: 'M9 10h.01' }],
        ['path', { d: 'M15 10h.01' }],
        ['path', { d: 'M8.5 14.5a4.5 4.5 0 0 0 7 0' }],
      ],
    }

    function Icon(props) {
      const name = props.name || 'alert'
      const size = props.size || 18
      const shapes = ICONS[name] || ICONS.alert
      return h(
        'svg',
        {
          className: 'ld-icon' + (props.className ? ' ' + props.className : ''),
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: props.strokeWidth || 1.8,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          focusable: 'false',
        },
        shapes.map((shape, index) => h(shape[0], { key: index, ...shape[1] })),
      )
    }

    function RadarArt() {
      return h(
        'svg',
        { className: 'ld-radar', viewBox: '0 0 120 88', 'aria-hidden': true },
        h('circle', { cx: 60, cy: 44, r: 35, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.16 }),
        h('circle', { cx: 60, cy: 44, r: 24, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.25 }),
        h('circle', { cx: 60, cy: 44, r: 13, fill: 'none', stroke: 'currentColor', strokeOpacity: 0.38 }),
        h('path', { d: 'M60 44 86 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeOpacity: 0.55 }),
        h('circle', { cx: 83, cy: 26, r: 3.2, fill: 'currentColor' }),
        h('rect', { x: 49, y: 34, width: 22, height: 20, rx: 5, fill: 'var(--dsw-alias-bg-layer-1)', stroke: 'currentColor', strokeWidth: 2 }),
        h('path', { d: 'M54 42h12M54 47h7', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' }),
      )
    }

    function formatBytes(value) {
      const bytes = Number(value) || 0
      if (bytes < 1024) return `${bytes} B`
      const units = ['KB', 'MB', 'GB', 'TB']
      let current = bytes / 1024
      let index = 0
      while (current >= 1024 && index < units.length - 1) {
        current /= 1024
        index += 1
      }
      return `${current >= 10 ? current.toFixed(0) : current.toFixed(1)} ${units[index]}`
    }

    function formatTime(timestamp, locale) {
      try {
        return new Date(timestamp).toLocaleTimeString(locale === 'zh' ? 'zh-CN' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
        })
      } catch {
        return new Date(timestamp).toLocaleTimeString()
      }
    }

    function initials(name) {
      const words = String(name || '').trim().split(/\s+/).filter(Boolean)
      if (words.length > 1) return Array.from((words[0][0] + words[1][0]).toUpperCase()).slice(0, 2).join('')
      return Array.from(words[0] || '?').slice(0, 2).join('').toUpperCase()
    }

    function Avatar(props) {
      const avatar = typeof props.avatar === 'string' ? props.avatar : ''
      const avatarImage = typeof props.avatarImage === 'string' ? props.avatarImage : ''
      return h(
        'span',
        {
          className: 'ld-avatar'
            + (!avatarImage && avatar ? ' ld-avatar-emoji' : '')
            + (props.className ? ' ' + props.className : ''),
          'aria-hidden': true,
        },
        avatarImage
          ? h('img', { className: 'ld-avatar-image', src: avatarImage, alt: '', draggable: false })
          : avatar || initials(props.name),
      )
    }

    function avatarImageError(code) {
      const error = new Error(code)
      error.code = code
      return error
    }

    async function loadAvatarImageFile(file) {
      if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
        throw avatarImageError('INVALID_AVATAR_IMAGE')
      }
      const sourceUrl = URL.createObjectURL(file)
      let image
      try {
        image = await new Promise((resolve, reject) => {
          const element = new Image()
          element.onload = () => resolve(element)
          element.onerror = () => reject(avatarImageError('INVALID_AVATAR_IMAGE'))
          element.src = sourceUrl
        })
      } catch (error) {
        URL.revokeObjectURL(sourceUrl)
        throw error
      }
      const width = image.naturalWidth || image.width
      const height = image.naturalHeight || image.height
      if (!width || !height) {
        URL.revokeObjectURL(sourceUrl)
        throw avatarImageError('INVALID_AVATAR_IMAGE')
      }
      if (width * height > 60000000) {
        URL.revokeObjectURL(sourceUrl)
        throw avatarImageError('AVATAR_IMAGE_TOO_LARGE')
      }
      return { url: sourceUrl, image, width, height }
    }

    function createInitialCropBox(width, height) {
      const minDim = Math.min(width, height)
      const size = Math.max(1, Math.min(minDim, Math.round(minDim * 0.8)))
      return {
        x: Math.max(0, Math.round((width - size) / 2)),
        y: Math.max(0, Math.round((height - size) / 2)),
        size,
      }
    }

    function minimumCropSize(source) {
      const minDim = Math.min(source.width, source.height)
      return Math.min(minDim, Math.max(16, Math.round(minDim * 0.15)))
    }

    function renderCroppedAvatarImage(source, box) {
      const boxSize = Math.max(1, Math.min(box.size, source.width, source.height))
      const sx = Math.min(source.width - boxSize, Math.max(0, box.x))
      const sy = Math.min(source.height - boxSize, Math.max(0, box.y))
      for (const [size, quality] of [[128, 0.86], [112, 0.8], [96, 0.72], [72, 0.64]]) {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const context = canvas.getContext('2d')
        if (!context) break
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(source.image, sx, sy, boxSize, boxSize, 0, 0, size, size)
        let dataUrl = canvas.toDataURL('image/webp', quality)
        if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', quality)
        if (dataUrl.length <= AVATAR_IMAGE_MAX_CHARS) return dataUrl
      }
      throw avatarImageError('AVATAR_IMAGE_TOO_LARGE')
    }

    async function copyText(value) {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(value)
          return
        } catch {}
      }
      const area = document.createElement('textarea')
      area.value = value
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.top = '-1000px'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      let copied = false
      try { copied = document.execCommand('copy') } finally { area.remove() }
      if (!copied) throw new Error('Copy failed')
    }

    const PAGE_CSS = `
      .ld-page{height:100%;min-height:0;overflow-y:auto;overflow-x:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit;font-size:14px;line-height:1.5;box-sizing:border-box;container-type:inline-size;text-align:left;}
      .ld-page *,.ld-page *::before,.ld-page *::after{box-sizing:border-box;}
      .ld-page button,.ld-page input,.ld-page textarea{font:inherit;}
      .ld-page button{cursor:pointer;}
      .ld-page button:disabled{cursor:not-allowed;opacity:.48;}
      .ld-page :focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-icon{display:block;flex:none;}
      .ld-shell{width:min(1180px,100%);margin:0 auto;padding:calc(var(--dsh-frame-top-clearance,0px) + 26px) clamp(16px,3.6vw,40px) 44px;display:flex;flex-direction:column;gap:18px;}
      .ld-header{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;}
      .ld-kicker{display:inline-flex;align-items:center;gap:8px;color:var(--dsw-alias-brand-primary);font-size:11.5px;font-weight:700;letter-spacing:.095em;text-transform:uppercase;}
      .ld-title{margin:5px 0 7px;font-size:clamp(27px,2.8vw,35px);line-height:1.12;font-weight:700;letter-spacing:-.025em;}
      .ld-subtitle{margin:0;color:var(--dsw-alias-label-secondary);font-size:14px;line-height:1.6;max-width:700px;}
      .ld-h2{margin:0;font-size:16px;line-height:1.35;font-weight:650;letter-spacing:-.01em;}
      .ld-h3{margin:0 0 5px;font-size:15px;font-weight:650;}
      .ld-sub{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.55;}
      .ld-card{min-width:0;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:16px;padding:18px;}
      .ld-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:14px;margin-bottom:14px;}
      .ld-section-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:12px;}
      .ld-overline{font-size:11px;font-weight:700;letter-spacing:.085em;color:var(--dsw-alias-label-secondary);text-transform:uppercase;}
      .ld-label{display:block;font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary);margin-bottom:7px;}
      .ld-time{flex:none;color:var(--dsw-alias-label-secondary);font-size:11.5px;white-space:nowrap;}
      .ld-page code{font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono",monospace;}
      .ld-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:36px;padding:0 14px;border-radius:10px;border:1px solid transparent;font-size:13px;font-weight:650;line-height:1;white-space:nowrap;transition:background-color .14s ease,border-color .14s ease,color .14s ease,filter .14s ease;}
      .ld-btn-sm{height:30px;padding:0 10px;border-radius:8px;font-size:12.5px;gap:6px;}
      .ld-btn-primary{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-brand-primary);}
      .ld-btn-primary:not(:disabled):hover{filter:brightness(1.06);}
      .ld-btn-secondary{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);}
      .ld-btn-secondary:not(:disabled):hover{border-color:var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-2));}
      .ld-btn-danger-text{color:var(--dsw-alias-state-error-primary);}
      .ld-btn-danger-text:not(:disabled):hover{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--dsw-alias-bg-layer-2));}
      .ld-icon-btn{width:30px;height:30px;padding:0;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;flex:none;}
      .ld-icon-btn:not(:disabled):hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}
      .ld-link{display:inline-flex;align-items:center;gap:5px;padding:2px 0;border:none;background:none;color:var(--dsw-alias-brand-primary);font-size:12px;font-weight:600;line-height:1.4;text-decoration:none;white-space:nowrap;}
      .ld-link:not(:disabled):hover{text-decoration:underline;text-underline-offset:3px;}
      .ld-input{flex:1;min-width:0;max-width:380px;height:34px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);border-radius:9px;padding:0 10px;}
      .ld-input:focus{border-color:var(--dsw-alias-brand-primary);}
      .ld-textarea{display:block;width:100%;min-height:132px;resize:vertical;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;padding:12px 13px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);line-height:1.65;}
      .ld-textarea:focus{border-color:var(--dsw-alias-brand-primary);}
      .ld-textarea::placeholder{color:var(--dsw-alias-label-secondary);opacity:.78;}
      .ld-self{display:flex;align-items:flex-start;gap:14px;}
      .ld-self-body{flex:1;min-width:0;}
      .ld-self-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;}
      .ld-self-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;flex:none;}
      .ld-self-name{font-size:18px;font-weight:650;line-height:1.35;overflow-wrap:anywhere;}
      .ld-self-meta{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-top:10px;font-size:12px;color:var(--dsw-alias-label-secondary);}
      .ld-status-inline{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-primary);font-weight:600;}
      .ld-dot{width:7px;height:7px;border-radius:999px;display:inline-block;flex:none;background:var(--dsw-alias-state-idle-primary);}
      .ld-dot-sm{width:6px;height:6px;}
      .ld-dot-ok{background:var(--dsw-alias-state-success-primary);}
      .ld-dot-warn{background:var(--dsw-alias-state-warn-primary);}
      .ld-dot-err{background:var(--dsw-alias-state-error-primary);}
      .ld-dir{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px dashed var(--dsw-alias-border-l1);font-size:12px;color:var(--dsw-alias-label-secondary);}
      .ld-dir code{min-width:0;max-width:100%;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary);}
      .ld-name-form{display:flex;flex-direction:column;gap:2px;}
      .ld-name-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;}
      .ld-avatar{width:40px;height:40px;border-radius:12px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary);font-size:13px;font-weight:700;letter-spacing:.02em;}
      .ld-avatar-lg{width:48px;height:48px;border-radius:14px;font-size:15px;}
      .ld-avatar-sm{width:26px;height:26px;border-radius:8px;font-size:11px;letter-spacing:.01em;}
      .ld-avatar-emoji{font-size:22px;font-weight:400;line-height:1;letter-spacing:0;}
      .ld-avatar-lg.ld-avatar-emoji{font-size:27px;}
      .ld-avatar-sm.ld-avatar-emoji{font-size:16px;}
      .ld-avatar-image{display:block;width:100%;height:100%;object-fit:cover;border-radius:inherit;}
      .ld-avatar-button{width:48px;height:48px;padding:0;border:0;border-radius:14px;background:transparent;display:inline-flex;align-items:center;justify-content:center;flex:none;}
      .ld-avatar-button:hover .ld-avatar{filter:brightness(1.06);}
      .ld-avatar-picker{margin:4px 0 12px;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);}
      .ld-avatar-picker-title{margin:0 0 8px;font-size:12.5px;font-weight:650;}
      .ld-avatar-options{display:flex;flex-wrap:wrap;gap:6px;}
      .ld-avatar-option{width:38px;height:38px;padding:0;border:1px solid var(--dsw-alias-border-l1);border-radius:10px;background:var(--dsw-alias-bg-layer-1);display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-primary);font-size:21px;line-height:1;}
      .ld-avatar-option:not(:disabled):hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-option-selected{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-option-initials{font-size:12px;font-weight:700;letter-spacing:.02em;}
      .ld-avatar-upload-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:10px;}
      .ld-avatar-upload{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12.5px;font-weight:650;line-height:1;cursor:pointer;}
      .ld-avatar-upload:hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-upload-selected{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));}
      .ld-avatar-upload-disabled{opacity:.48;pointer-events:none;}
      .ld-avatar-upload:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-avatar-crop-stage{display:flex;justify-content:center;align-items:center;margin:12px 0;padding:0 2px;}
      .ld-avatar-crop-image{position:relative;max-width:100%;margin:0 auto;overflow:hidden;border-radius:10px;background:var(--dsw-alias-bg-base);line-height:0;user-select:none;touch-action:none;box-shadow:0 0 0 1px var(--dsw-alias-border-l1);}
      .ld-avatar-crop-image>img{display:block;width:100%;height:100%;pointer-events:none;user-select:none;-webkit-user-drag:none;}
      .ld-avatar-crop-box{position:absolute;z-index:2;box-sizing:border-box;border:2px solid var(--dsw-alias-bg-base);border-radius:4px;box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-label-primary) 55%,transparent),0 0 0 2000px color-mix(in srgb,var(--dsw-alias-bg-base) 65%,transparent);cursor:move;touch-action:none;}
      .ld-avatar-crop-grid{position:absolute;background:color-mix(in srgb,var(--dsw-alias-bg-base) 60%,transparent);pointer-events:none;}
      .ld-avatar-crop-grid-v{top:0;bottom:0;width:1px;}
      .ld-avatar-crop-grid-h{left:0;right:0;height:1px;}
      .ld-avatar-crop-handle{position:absolute;z-index:3;width:16px;height:16px;border-radius:50%;border:2px solid var(--dsw-alias-bg-base);background:var(--dsw-alias-brand-primary);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-label-primary) 45%,transparent);touch-action:none;box-sizing:border-box;}
      .ld-avatar-crop-handle-nw{left:2px;top:2px;cursor:nwse-resize;}
      .ld-avatar-crop-handle-ne{right:2px;top:2px;cursor:nesw-resize;}
      .ld-avatar-crop-handle-sw{left:2px;bottom:2px;cursor:nesw-resize;}
      .ld-avatar-crop-handle-se{right:2px;bottom:2px;cursor:nwse-resize;}
      .ld-avatar-crop-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;}
      .ld-avatar-picker-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;}
      .ld-avatar-hint{font-size:11.5px;color:var(--dsw-alias-label-secondary);line-height:1.5;}
      .ld-warnings{display:flex;flex-direction:column;gap:8px;}
      .ld-warning{display:flex;gap:9px;align-items:flex-start;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 34%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-layer-1));border-radius:11px;color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:1.55;}
      .ld-warning>.ld-icon{margin-top:2px;color:var(--dsw-alias-state-warn-primary);}
      .ld-warning p{margin:0;min-width:0;overflow-wrap:anywhere;}
      .ld-access{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 48%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 6%,var(--dsw-alias-bg-layer-1));}
      .ld-access-blocked{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 42%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 5%,var(--dsw-alias-bg-layer-1));}
      .ld-access-head{display:flex;align-items:flex-start;gap:12px;min-width:0;}
      .ld-access-icon{width:38px;height:38px;border-radius:11px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 15%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-warn-primary);}
      .ld-access-blocked .ld-access-icon{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-error-primary);}
      .ld-access-body{min-width:0;flex:1;}
      .ld-access-copy{margin:5px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.65;max-width:880px;overflow-wrap:anywhere;}
      .ld-access-steps{margin:12px 0 0;padding-left:20px;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:1.8;}
      .ld-access-steps li::marker{color:var(--dsw-alias-brand-primary);font-weight:700;}
      .ld-access-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px;align-items:center;}
      .ld-notice{position:sticky;top:calc(var(--dsh-frame-top-clearance,0px) + 10px);z-index:6;display:flex;align-items:flex-start;gap:9px;padding:10px 12px;border-radius:11px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-overlay);box-shadow:0 6px 22px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent);font-size:13px;line-height:1.5;}
      .ld-notice>.ld-icon{margin-top:2px;}
      .ld-notice-success{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 38%,var(--dsw-alias-border-l1));}
      .ld-notice-success>.ld-icon{color:var(--dsw-alias-state-success-primary);}
      .ld-notice-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 42%,var(--dsw-alias-border-l1));}
      .ld-notice-error>.ld-icon{color:var(--dsw-alias-state-error-primary);}
      .ld-notice-info>.ld-icon{color:var(--dsw-alias-brand-primary);}
      .ld-notice-text{flex:1;min-width:0;overflow-wrap:anywhere;}
      .ld-notice-close{width:24px;height:24px;padding:0;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center;flex:none;margin:-2px -3px 0 0;}
      .ld-notice-close:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);}
      .ld-peers{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;}
      .ld-peer{display:flex;align-items:center;gap:11px;min-width:0;text-align:left;font:inherit;color:inherit;padding:12px 13px;border:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);border-radius:13px;transition:border-color .14s ease,background-color .14s ease;}
      .ld-peer:hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);}
      .ld-peer-selected{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));}
      .ld-peer-body{display:flex;flex-direction:column;min-width:0;gap:2px;flex:1;}
      .ld-peer-name-row{display:flex;align-items:center;gap:6px;min-width:0;}
      .ld-peer-name{font-size:13.5px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .ld-recent-pill{display:inline-flex;align-items:center;height:17px;padding:0 5px;border-radius:999px;flex:none;font-size:9.5px;font-weight:700;line-height:1;color:var(--dsw-alias-state-success-primary);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,var(--dsw-alias-bg-layer-2));}
      .ld-peer-meta{display:flex;align-items:center;gap:6px;color:var(--dsw-alias-label-secondary);font-size:11.5px;}
      .ld-peer-check{width:20px;height:20px;border-radius:999px;flex:none;display:inline-flex;align-items:center;justify-content:center;}
      .ld-peer-selected .ld-peer-check{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);}
      .ld-peer-selected .ld-avatar{background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);}
      .ld-empty{display:flex;align-items:center;gap:20px;border:1px dashed var(--dsw-alias-border-l2);border-radius:15px;padding:20px 22px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 70%,transparent);}
      .ld-radar{width:112px;height:82px;flex:none;color:var(--dsw-alias-brand-primary);opacity:.82;}
      .ld-empty-copy{max-width:590px;}
      .ld-workspace{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"send pending" "outbox inbox";gap:18px;align-items:start;}
      .ld-send{grid-area:send;}
      .ld-receive-top{grid-area:pending;display:flex;flex-direction:column;gap:12px;min-width:0;}
      .ld-outbox{grid-area:outbox;}
      .ld-inbox{grid-area:inbox;}
      .ld-tabs{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:10px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l1);flex:none;}
      .ld-tab{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border:none;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12.5px;font-weight:600;}
      .ld-tab-active{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent);}
      .ld-tab-panel{display:flex;flex-direction:column;gap:10px;}
      .ld-field-foot{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap;}
      .ld-field-foot .ld-sub{margin:0;max-width:520px;}
      .ld-counter{flex:none;color:var(--dsw-alias-label-secondary);font-size:11.5px;font-variant-numeric:tabular-nums;padding-top:2px;}
      .ld-counter-over{color:var(--dsw-alias-state-error-primary);}
      .ld-actions{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;}
      .ld-actions-nowrap{flex-wrap:nowrap;}
      .ld-drop{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:5px;min-height:150px;border:1.5px dashed var(--dsw-alias-border-l2);border-radius:13px;padding:18px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 65%,transparent);color:var(--dsw-alias-label-secondary);cursor:pointer;transition:border-color .14s ease,background-color .14s ease;}
      .ld-drop:hover,.ld-dragover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,var(--dsw-alias-bg-layer-2));}
      .ld-drop:focus-within{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-drop strong{font-size:13.5px;color:var(--dsw-alias-label-primary);}
      .ld-drop>.ld-icon{color:var(--dsw-alias-brand-primary);}
      .ld-file-card{display:flex;align-items:center;gap:11px;padding:11px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);min-width:0;}
      .ld-file-glyph{width:38px;height:38px;border-radius:10px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 13%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-brand-primary);}
      .ld-file-glyph-sm{width:32px;height:32px;border-radius:9px;}
      .ld-file-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
      .ld-file-info strong{font-size:13px;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .ld-file-info>span{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;}
      .ld-file-info>.ld-file-error{color:var(--dsw-alias-state-error-primary);font-weight:600;}
      .ld-quiet{display:flex;align-items:center;gap:8px;padding:8px 0 2px;color:var(--dsw-alias-label-secondary);font-size:12.5px;}
      .ld-quiet>.ld-icon{opacity:.72;}
      .ld-requests{display:flex;flex-direction:column;gap:10px;}
      .ld-request{border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 5%,var(--dsw-alias-bg-layer-1));border-radius:13px;padding:12px;}
      .ld-request-head{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;}
      .ld-request-from{font-size:12px;font-weight:600;min-width:0;overflow-wrap:anywhere;}
      .ld-request-head .ld-time{margin-left:auto;}
      .ld-kind{display:inline-flex;align-items:center;gap:4px;height:21px;padding:0 7px;border-radius:999px;font-size:10.5px;font-weight:700;line-height:1;flex:none;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);}
      .ld-kind-text{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,var(--dsw-alias-bg-layer-2));}
      .ld-pending-text{margin-top:9px;padding:10px 11px;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l1);border-radius:10px;font-size:13px;line-height:1.6;white-space:pre-wrap;overflow-wrap:anywhere;max-height:160px;overflow-y:auto;}
      .ld-file-brief{display:flex;align-items:center;gap:10px;margin-top:9px;min-width:0;}
      .ld-request-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:10px;}
      .ld-expiry{font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;}
      .ld-progress{height:7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden;margin-top:8px;}
      .ld-progress-fill{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary);transition:width .2s ease;}
      .ld-active{display:flex;flex-direction:column;gap:3px;padding:10px 0;}
      .ld-active+.ld-active{border-top:1px solid var(--dsw-alias-border-l1);}
      .ld-progress-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);margin-top:8px;}
      .ld-failures{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,var(--dsw-alias-border-l1));}
      .ld-failure{display:flex;align-items:flex-start;gap:8px;padding:8px 0;}
      .ld-failure+.ld-failure{border-top:1px solid var(--dsw-alias-border-l1);}
      .ld-failure>.ld-icon{color:var(--dsw-alias-state-error-primary);margin-top:2px;}
      .ld-failure strong{font-size:12.5px;overflow-wrap:anywhere;}
      .ld-failure p{margin:2px 0 0;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;}
      .ld-event{display:flex;align-items:flex-start;gap:8px;padding:7px 0;font-size:12px;line-height:1.55;color:var(--dsw-alias-label-secondary);}
      .ld-event+.ld-event{border-top:1px solid var(--dsw-alias-border-l1);}
      .ld-event>.ld-icon{margin-top:2px;flex:none;}
      .ld-event span{min-width:0;overflow-wrap:anywhere;}
      .ld-received{display:flex;flex-direction:column;gap:9px;}
      .ld-received-item{padding:11px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);min-width:0;}
      .ld-received-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
      .ld-received-meta{font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:0;overflow-wrap:anywhere;}
      .ld-received-head .ld-link{margin-left:auto;}
      .ld-received-text{margin-top:8px;font-size:13px;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow-y:auto;}
      .ld-file-item{display:flex;align-items:center;gap:10px;}
      .ld-file-actions{display:flex;align-items:center;gap:4px;flex:none;}
      .ld-saved-path{display:block;max-width:100%;margin-top:4px;padding:5px 7px;border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:10.5px;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .ld-outbox-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;}
      .ld-out-item{min-width:0;padding:12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-base);}
      .ld-out-head{display:flex;align-items:center;gap:8px;min-width:0;}
      .ld-out-peer{font-size:11.5px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;}
      .ld-out-name{margin-top:8px;font-size:12.5px;min-width:0;}
      .ld-out-name strong{font-size:12.5px;font-weight:600;overflow-wrap:anywhere;}
      .ld-out-file{display:flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap;}
      .ld-out-preview{display:block;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .ld-size{color:var(--dsw-alias-label-secondary);font-size:11px;flex:none;}
      .ld-out-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:9px;min-height:20px;}
      .ld-out-status{font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;line-height:1.45;}
      .ld-status-ok{color:var(--dsw-alias-state-success-primary);}
      .ld-status-err{color:var(--dsw-alias-state-error-primary);}
      .ld-page-center{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px;text-align:center;}
      .ld-page-center h2{margin:2px 0 0;font-size:18px;}
      .ld-page-center p{max-width:540px;margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6;overflow-wrap:anywhere;}
      .ld-page-center>.ld-icon{color:var(--dsw-alias-state-error-primary);}
      .ld-spinner{display:inline-block;flex:none;width:14px;height:14px;border:2px solid color-mix(in srgb,currentColor 28%,transparent);border-top-color:currentColor;border-radius:999px;animation:ld-spin .75s linear infinite;}
      .ld-spinner-lg{width:22px;height:22px;border-width:2.5px;color:var(--dsw-alias-brand-primary);}
      .ld-footer-note{display:flex;align-items:flex-start;justify-content:center;gap:7px;margin:2px auto 0;max-width:880px;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.6;text-align:center;}
      .ld-footer-note>.ld-icon{margin-top:2px;}
      .ld-visually-hidden{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important;}
      @keyframes ld-spin{to{transform:rotate(360deg)}}
      @container (max-width:860px){
        .ld-workspace{grid-template-columns:minmax(0,1fr);grid-template-areas:"send" "pending" "outbox" "inbox";}
        .ld-pending-empty{display:none;}
      }
      @container (max-width:560px){
        .ld-shell{padding-left:14px;padding-right:14px;padding-top:calc(var(--dsh-frame-top-clearance,0px) + 18px);gap:15px;}
        .ld-card{padding:15px;border-radius:14px;}
        .ld-card-head,.ld-section-head{flex-wrap:wrap;}
        .ld-empty{align-items:flex-start;flex-direction:column;gap:12px;padding:17px;}
        .ld-radar{width:94px;height:69px;}
        .ld-self{gap:11px;}
        .ld-avatar-lg{width:42px;height:42px;border-radius:12px;font-size:13px;}
        .ld-avatar-lg.ld-avatar-emoji{font-size:24px;}
        .ld-avatar-button{width:42px;height:42px;border-radius:12px;}
        .ld-peers{grid-template-columns:minmax(0,1fr);}
        .ld-outbox-list{grid-template-columns:minmax(0,1fr);}
        .ld-actions-nowrap{flex-wrap:wrap;}
        .ld-file-item{flex-wrap:wrap;align-items:flex-start;}
        .ld-file-actions{width:100%;justify-content:flex-end;}
      }
      @media (prefers-reduced-motion:reduce){
        .ld-btn,.ld-peer,.ld-drop,.ld-progress-fill{transition:none;}
        .ld-spinner{animation-duration:1.6s;}
      }
    `

    const BADGE_CSS = `
      .ld-nav-trailing{position:relative;display:inline-flex;align-items:center;justify-content:center;width:max-content;}
      .ld-nav-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-size:10.5px;font-weight:750;line-height:1;font-variant-numeric:tabular-nums;}
      .ld-nav-badge-warn{background:var(--dsw-alias-state-warn-primary);color:var(--dsw-alias-bg-base);}
      .ld-nav-trailing-collapsed .ld-nav-badge{position:absolute;top:-7px;right:-9px;min-width:15px;height:15px;padding:0 3px;font-size:9px;box-shadow:0 0 0 2px var(--dsw-alias-bg-base);}
    `

    const INCOMING_CSS = `
      .ld-incoming-layer{position:fixed;top:calc(var(--dsh-frame-overlay-top,var(--dsh-frame-top-clearance,0px)) + 8px);left:0;right:0;z-index:40;display:flex;justify-content:center;box-sizing:border-box;padding:0 16px;pointer-events:none;}
      .ld-incoming-banner{pointer-events:auto;display:flex;align-items:center;gap:10px;min-width:0;max-width:100%;padding:10px 14px 10px 10px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 38%,var(--dsw-alias-border-l1));border-radius:14px;background:var(--dsw-alias-bg-overlay);color:var(--dsw-alias-label-primary);box-shadow:0 12px 34px color-mix(in srgb,var(--dsw-alias-label-primary) 20%,transparent),0 2px 7px color-mix(in srgb,var(--dsw-alias-label-primary) 10%,transparent);font:inherit;font-size:13.5px;line-height:1.4;text-align:left;cursor:pointer;animation:ld-incoming-slide .18s ease-out;}
      .ld-incoming-banner:hover{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,var(--dsw-alias-bg-overlay));}
      .ld-incoming-banner:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px;}
      .ld-incoming-badge{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-brand-primary);flex:none;}
      .ld-incoming-banner .ld-icon{display:block;flex:none;}
      .ld-incoming-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:650;}
      .ld-incoming-cta{display:inline-flex;align-items:center;gap:4px;flex:none;margin-left:2px;color:var(--dsw-alias-brand-primary);font-size:12px;font-weight:650;white-space:nowrap;}
      @keyframes ld-incoming-slide{from{opacity:0;transform:translateY(-8px);}to{opacity:1;transform:translateY(0);}}
      @media (prefers-reduced-motion:reduce){.ld-incoming-banner{animation:none;}}
      @media (max-width:520px){.ld-incoming-open-label{display:none;}.ld-incoming-banner{gap:8px;padding-right:10px;}}
    `

    function createStateStore() {
      let snapshot = { loading: true, state: null, error: null }
      const listeners = new Set()
      const controllers = new Set()
      let inflight = null
      let version = 0
      let disposed = false

      function emit() {
        for (const listener of [...listeners]) {
          try { listener(snapshot) } catch {}
        }
      }

      function publish(next) {
        snapshot = next
        emit()
      }

      async function request(pathName, options) {
        const controller = new AbortController()
        controllers.add(controller)
        const opts = options || {}
        const headers = { Accept: 'application/json', ...(opts.headers || {}) }
        try {
          const response = await fetch(API_PREFIX + pathName, {
            ...opts,
            headers,
            credentials: 'same-origin',
            cache: 'no-store',
            signal: controller.signal,
          })
          const raw = await response.text()
          let body = null
          try { body = raw ? JSON.parse(raw) : null } catch {}
          if (!response.ok || !body || body.ok === false) {
            const detail = body && body.error ? body.error : {}
            const error = new Error(detail.message || body && body.message || `HTTP ${response.status}`)
            error.code = detail.code || `HTTP_${response.status}`
            error.status = response.status
            throw error
          }
          return body
        } finally {
          controllers.delete(controller)
        }
      }

      async function refresh() {
        if (disposed) return
        if (inflight) return inflight
        const startVersion = version
        inflight = (async () => {
          try {
            const body = await request('/api/state', { method: 'GET' })
            if (!disposed && version === startVersion) {
              publish({ loading: false, state: body.state, error: null })
            }
          } catch (error) {
            if (disposed || error && error.name === 'AbortError') return
            if (version === startVersion) {
              publish({ loading: false, state: snapshot.state, error: error instanceof Error ? error : new Error(String(error)) })
            }
          } finally {
            inflight = null
          }
        })()
        return inflight
      }

      async function action(pathName, options) {
        const body = await request(pathName, options)
        if (!disposed) {
          version += 1
          if (body.state) publish({ loading: false, state: body.state, error: null })
        }
        return body
      }

      function dispose() {
        disposed = true
        for (const controller of controllers) {
          try { controller.abort() } catch {}
        }
        controllers.clear()
        listeners.clear()
      }

      return {
        get: () => snapshot,
        subscribe(listener) {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        refresh,
        action,
        dispose,
      }
    }

    function createActions(store) {
      const post = (pathName, payload) => store.action(pathName, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {}),
      })
      return {
        refresh: () => post('/api/refresh'),
        checkAccess: () => post('/api/access/check'),
        fixAccess: () => post('/api/access/fix'),
        acknowledgeAccess: () => post('/api/access/acknowledge'),
        openAccess: (target) => post('/api/access/open', { target }),
        saveName: (displayName) => post('/api/settings', { displayName }),
        saveAvatar: (avatar) => post('/api/settings', { avatar }),
        saveAvatarImage: (avatarImage) => post('/api/settings', { avatarImage }),
        sendText: (peerId, text) => post('/api/outgoing/text', { peerId, text }),
        sendFile: (peerId, file) => {
          const query = new URLSearchParams({
            peerId,
            name: file.name,
            mime: file.type || 'application/octet-stream',
            size: String(file.size),
          })
          return store.action(`/api/outgoing/file?${query.toString()}`, {
            method: 'POST',
            headers: { 'Content-Type': file.type || 'application/octet-stream' },
            body: file,
          })
        },
        accept: (id) => post(`/api/incoming/${encodeURIComponent(id)}/accept`),
        decline: (id) => post(`/api/incoming/${encodeURIComponent(id)}/decline`),
        cancel: (id) => post(`/api/outgoing/${encodeURIComponent(id)}/cancel`),
        revealReceived: (id) => post(`/api/received/${encodeURIComponent(id)}/reveal`),
      }
    }

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'lan-drop: English dictionary')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'lan-drop: Chinese dictionary')

        const store = createStateStore()
        const actions = createActions(store)

        function useLocaleRevision() {
          const [, rerender] = React.useReducer((value) => value + 1, 0)
          React.useEffect(() => ctx.locale.subscribe(rerender), [])
        }

        function useSnapshot() {
          const [snapshot, setSnapshot] = React.useState(() => store.get())
          React.useEffect(() => store.subscribe(setSnapshot), [])
          return snapshot
        }

        function warnText(error, port, scope) {
          if (!error) return ''
          const code = error.code || 'LISTEN_FAILED'
          if (scope === 'discovery') {
            if (code === 'PORT_IN_USE') return t('warn.discovery.portInUse', { port })
            if (code === 'PORT_FORBIDDEN') return t('warn.discovery.portForbidden', { port })
            if (code === 'DISCOVERY_RUNTIME') return t('warn.discovery.runtime', { error: error.message || '' })
            return t('warn.discovery.listenFailed', { error: error.message || t('common.unknownError') })
          }
          if (code === 'PORT_IN_USE') return t('warn.http.portInUse', { port })
          if (code === 'PORT_FORBIDDEN') return t('warn.http.portForbidden', { port })
          return t('warn.http.listenFailed', { error: error.message || t('common.unknownError') })
        }

        function errorText(error, state) {
          const code = error && error.code
          const limits = state && state.limits ? state.limits : {}
          if (code) {
            const key = `errors.${code}`
            const params = {
              limit: formatBytes(limits.maxFileBytes || 0),
              max: limits.maxTextLength || 0,
              error: error.message || '',
            }
            const translated = t(key, params)
            if (translated !== key) return translated
          }
          return (error && error.message) || t('common.unknownError')
        }

        ctx.effect(() => {
          const tick = () => {
            if (!document.hidden) void store.refresh()
          }
          tick()
          const timer = window.setInterval(tick, 1000)
          const onWake = () => { if (!document.hidden) void store.refresh() }
          document.addEventListener('visibilitychange', onWake)
          window.addEventListener('focus', onWake)
          return () => {
            window.clearInterval(timer)
            document.removeEventListener('visibilitychange', onWake)
            window.removeEventListener('focus', onWake)
            store.dispose()
          }
        }, 'lan-drop: state polling')

        function NavIcon({ size }) {
          return h(Icon, { name: 'transfer', size: size || 18, strokeWidth: 1.9 })
        }

        function NavTrailing({ wide }) {
          useLocaleRevision()
          const snapshot = useSnapshot()
          const state = snapshot.state
          const count = state && state.pendingIncoming ? state.pendingIncoming.length : 0
          const setupRequired = Boolean(state) && !(state.access && state.access.ready === true)
          if (!count && !setupRequired) return null
          return h(
            React.Fragment,
            null,
            h('style', null, BADGE_CSS),
            h(
              'span',
              { className: 'ld-nav-trailing' + (wide ? '' : ' ld-nav-trailing-collapsed') },
              h(
                'span',
                {
                  className: 'ld-nav-badge' + (setupRequired ? ' ld-nav-badge-warn' : ''),
                  role: 'status',
                  'aria-live': 'polite',
                  'aria-atomic': 'true',
                  'aria-label': setupRequired ? t('nav.setupRequired') : t('nav.pendingBadge', { count }),
                },
                setupRequired ? '!' : count > 99 ? '99+' : String(count),
              ),
            ),
          )
        }

        function IncomingNotice(props) {
          useLocaleRevision()
          const snapshot = useSnapshot()
          const activePanelId = props.usePanelInfo((info) => info.activePanelId)
          const pending = snapshot.state && Array.isArray(snapshot.state.pendingIncoming)
            ? snapshot.state.pendingIncoming
            : []
          if (pending.length === 0 || activePanelId === PANEL_ID) return null

          const names = []
          const seenNames = new Set()
          for (const item of pending) {
            const name = item && typeof item.fromName === 'string' && item.fromName.trim()
              ? item.fromName.trim()
              : t('notice.unknownSender')
            if (!seenNames.has(name)) {
              seenNames.add(name)
              names.push(name)
            }
          }
          const locale = ctx.locale.getLocale()
          const separator = locale && locale.active === 'zh' ? '、' : ', '
          const label = t('notice.incoming', { name: names.join(separator) })
          const openLabel = t('notice.open')
          return h(
            'div',
            {
              className: 'ld-incoming-layer',
              role: 'status',
              'aria-live': 'polite',
              'aria-atomic': 'true',
            },
            h('style', null, INCOMING_CSS),
            h(
              'button',
              {
                type: 'button',
                className: 'ld-incoming-banner',
                title: `${label} — ${openLabel}`,
                onClick: () => ctx.layout.selectPanel(PANEL_ID),
              },
              h('span', { className: 'ld-incoming-badge' }, h(Icon, { name: 'inbox', size: 17 })),
              h('span', { className: 'ld-incoming-text' }, label),
              h(
                'span',
                { className: 'ld-incoming-cta' },
                h('span', { className: 'ld-incoming-open-label' }, openLabel),
                h(Icon, { name: 'transfer', size: 14 }),
              ),
            ),
          )
        }

        function LanDropPage() {
          useLocaleRevision()
          const snapshot = useSnapshot()
          const data = snapshot.state
          const locale = ctx.locale.getLocale().active
          const [tab, setTab] = React.useState('text')
          const [text, setText] = React.useState('')
          const [file, setFile] = React.useState(null)
          const [targetId, setTargetId] = React.useState('')
          const [busy, setBusy] = React.useState({})
          const busyRef = React.useRef({})
          const [notice, setNotice] = React.useState(null)
          const [editingName, setEditingName] = React.useState(false)
          const [editingAvatar, setEditingAvatar] = React.useState(false)
          const [nameDraft, setNameDraft] = React.useState('')
          const [dragOver, setDragOver] = React.useState(false)
          const fileInputRef = React.useRef(null)
          const avatarInputRef = React.useRef(null)
          const [cropSource, setCropSource] = React.useState(null)
          const [cropBox, setCropBox] = React.useState(null)
          const cropImageRef = React.useRef(null)
          const avatarCropUrlRef = React.useRef(null)
          const cropDragRef = React.useRef(null)
          const fileRef = React.useRef(null)
          const noticeSeq = React.useRef(0)
          const [announcement, setAnnouncement] = React.useState(null)
          const liveSeq = React.useRef(0)
          const liveRef = React.useRef(null)

          const peers = data ? data.peers || [] : []
          const selectedPeer = peers.find((peer) => peer.id === targetId) || null
          const pending = data ? data.pendingIncoming || [] : []
          const activeIncoming = data ? data.activeIncoming || [] : []
          const incomingFailures = data ? data.incomingFailures || [] : []
          const incomingNotices = data ? data.incomingNotices || [] : []
          const received = data ? data.received || [] : []
          const outgoing = data ? data.outgoing || [] : []
          const limits = data && data.limits ? data.limits : { maxFileBytes: 0, maxTextLength: 0 }
          const access = data && data.access ? data.access : {}
          const accessReady = access.ready === true
          const avatarBusy = !!busy.avatar || !!busy['avatar-load']

          function itemLabel(item) {
            return item.kind === 'text' ? (locale === 'zh' ? '文本消息' : 'a text message') : item.name
          }

          function noticeText(item) {
            return t(item.status === 'canceled' ? 'inbox.notice.canceled' : 'inbox.notice.expired', {
              name: item.fromName,
              item: itemLabel(item),
            })
          }

          React.useEffect(() => {
            if (targetId && !peers.some((peer) => peer.id === targetId)) setTargetId('')
          }, [targetId, peers])

          React.useEffect(() => {
            if (!notice) return undefined
            const timer = window.setTimeout(() => {
              setNotice((current) => current && current.id === notice.id ? null : current)
            }, notice.kind === 'error' ? 8000 : 5000)
            return () => window.clearTimeout(timer)
          }, [notice])

          React.useEffect(() => () => {
            if (avatarCropUrlRef.current) {
              URL.revokeObjectURL(avatarCropUrlRef.current)
              avatarCropUrlRef.current = null
            }
          }, [])

          React.useEffect(() => {
            if (!data) return
            const seen = liveRef.current
            if (!seen) {
              liveRef.current = {
                pending: new Set(pending.map((item) => item.id)),
                received: new Set(received.map((item) => item.id)),
                notices: new Set(incomingNotices.map((item) => item.id)),
                failures: new Set(incomingFailures.map((item) => item.id)),
                outgoing: new Map(outgoing.map((item) => [item.id, item.status])),
              }
              if (pending.length > 0) {
                liveSeq.current += 1
                setAnnouncement({ text: t('sr.pendingCount', { count: pending.length }), id: liveSeq.current })
              }
              return
            }
            const messages = []
            for (const item of pending) {
              if (!seen.pending.has(item.id)) {
                messages.push(t('sr.newRequest', { name: item.fromName, item: itemLabel(item) }))
              }
            }
            for (const item of received) {
              if (!seen.received.has(item.id) && item.kind === 'file') {
                messages.push(t('sr.received', { item: item.name, name: item.fromName }))
              }
            }
            for (const item of incomingNotices) {
              if (!seen.notices.has(item.id)) messages.push(noticeText(item))
            }
            for (const item of incomingFailures) {
              if (!seen.failures.has(item.id)) {
                messages.push(t('sr.receiveFailed', {
                  name: item.name || item.fromName,
                  error: errorText({ code: item.errorCode, message: item.error }, data),
                }))
              }
            }
            for (const item of outgoing) {
              const previous = seen.outgoing.get(item.id)
              if (previous === undefined || previous === item.status) continue
              const label = item.kind === 'text'
                ? item.textPreview || (locale === 'zh' ? '文本消息' : 'a text message')
                : item.name
              if (item.status === 'sent') messages.push(t('sr.sent', { name: item.peerName, item: label }))
              else if (item.status === 'declined') messages.push(t('sr.declined', { name: item.peerName, item: label }))
              else if (item.status === 'expired') messages.push(t('sr.expired', { name: item.peerName, item: label }))
              else if (item.status === 'failed') {
                messages.push(t('sr.sendFailed', {
                  name: item.peerName,
                  item: label,
                  error: errorText({ code: item.errorCode, message: item.error }, data),
                }))
              }
            }
            seen.pending = new Set(pending.map((item) => item.id))
            seen.received = new Set(received.map((item) => item.id))
            seen.notices = new Set(incomingNotices.map((item) => item.id))
            seen.failures = new Set(incomingFailures.map((item) => item.id))
            seen.outgoing = new Map(outgoing.map((item) => [item.id, item.status]))
            if (messages.length > 0) {
              liveSeq.current += 1
              setAnnouncement({ text: messages.join(' '), id: liveSeq.current })
            }
          }, [data])

          function showNotice(kind, message) {
            noticeSeq.current += 1
            setNotice({ kind, text: message, id: noticeSeq.current })
          }

          async function run(key, operation) {
            if (busyRef.current[key]) return
            busyRef.current[key] = true
            setBusy({ ...busyRef.current })
            try {
              await operation()
            } catch (error) {
              showNotice('error', errorText(error, data))
            } finally {
              delete busyRef.current[key]
              setBusy({ ...busyRef.current })
              void store.refresh()
            }
          }

          async function handleCopy(value, successKey) {
            try {
              await copyText(value)
              showNotice('success', t(successKey))
            } catch {
              showNotice('error', t('common.copyFailed'))
            }
          }

          function refreshPeers() {
            void run('refresh', async () => {
              const body = await actions.refresh()
              if (body.refreshed) showNotice('success', t('nearby.searchSent'))
              else showNotice('error', t('warn.discovery.down'))
            })
          }

          function checkAccess() {
            void run('access-check', async () => {
              const body = await actions.checkAccess()
              const ready = body.state && body.state.access && body.state.access.ready === true
              showNotice(ready ? 'success' : 'info', t(ready ? 'access.checkedOk' : 'access.checkedPending'))
            })
          }

          function fixAccess() {
            void run('access-fix', async () => {
              await actions.fixAccess()
              showNotice('success', t('access.fixed'))
            })
          }

          function acknowledgeAccess() {
            void run('access-ack', async () => {
              await actions.acknowledgeAccess()
              showNotice('success', t('access.acknowledgedToast'))
            })
          }

          function openAccessSettings(target) {
            void run('access-open', async () => {
              await actions.openAccess(target)
              showNotice('info', t('access.openSettingsSent'))
            })
          }

          function accessButton(key, label, busyLabel, busyKey, iconName, className, onClick) {
            const active = !!busy[busyKey]
            return h(
              'button',
              {
                key,
                type: 'button',
                className: 'ld-btn ' + className,
                disabled: active,
                onClick,
              },
              active ? h('span', { className: 'ld-spinner', 'aria-hidden': true }) : h(Icon, { name: iconName, size: 14 }),
              active ? busyLabel : label,
            )
          }

          function clearAvatarCrop() {
            if (avatarCropUrlRef.current) {
              URL.revokeObjectURL(avatarCropUrlRef.current)
              avatarCropUrlRef.current = null
            }
            cropDragRef.current = null
            setCropSource(null)
            setCropBox(null)
          }

          function closeAvatarPicker() {
            clearAvatarCrop()
            setEditingAvatar(false)
          }

          function startNameEdit() {
            if (!data) return
            setNameDraft(data.self.name)
            closeAvatarPicker()
            setEditingName(true)
          }

          function startAvatarEdit() {
            setEditingName(false)
            if (editingAvatar) closeAvatarPicker()
            else setEditingAvatar(true)
          }

          function chooseAvatar(avatar) {
            void run('avatar', async () => {
              await actions.saveAvatar(avatar)
              closeAvatarPicker()
              showNotice('success', t('avatar.updated'))
            })
          }

          function chooseAvatarImageFile(event) {
            const input = event.target
            const selected = input.files && input.files[0]
            input.value = ''
            if (!selected) return
            void run('avatar-load', async () => {
              const loaded = await loadAvatarImageFile(selected)
              if (avatarCropUrlRef.current) URL.revokeObjectURL(avatarCropUrlRef.current)
              avatarCropUrlRef.current = loaded.url
              setCropSource(loaded)
              setCropBox(createInitialCropBox(loaded.width, loaded.height))
            })
          }

          function resetAvatarCrop() {
            if (!cropSource) return
            setCropBox(createInitialCropBox(cropSource.width, cropSource.height))
          }

          function beginCropDrag(event, type, corner) {
            if (!cropSource || !cropBox || avatarBusy || !cropImageRef.current) return
            event.preventDefault()
            if (type === 'resize') event.stopPropagation()
            const rect = cropImageRef.current.getBoundingClientRect()
            if (!rect.width || !rect.height) return
            const capture = event.currentTarget
            cropDragRef.current = {
              pointerId: event.pointerId,
              type,
              corner,
              startX: event.clientX,
              startY: event.clientY,
              startBox: { ...cropBox },
              rectWidth: rect.width,
              rectHeight: rect.height,
              capture,
            }
            try { capture.setPointerCapture(event.pointerId) } catch {}
          }

          function onCropBoxPointerDown(event) {
            beginCropDrag(event, 'move')
          }

          function onCropHandlePointerDown(event, corner) {
            beginCropDrag(event, 'resize', corner)
          }

          function onCropPointerMove(event) {
            const drag = cropDragRef.current
            if (!drag || drag.pointerId !== event.pointerId || !cropSource) return
            const dx = (event.clientX - drag.startX) / drag.rectWidth * cropSource.width
            const dy = (event.clientY - drag.startY) / drag.rectHeight * cropSource.height
            const box = drag.startBox
            if (drag.type === 'move') {
              setCropBox({
                x: Math.min(Math.max(0, cropSource.width - box.size), Math.max(0, box.x + dx)),
                y: Math.min(Math.max(0, cropSource.height - box.size), Math.max(0, box.y + dy)),
                size: box.size,
              })
              return
            }
            let anchorX = box.x
            let anchorY = box.y
            let size = box.size
            if (drag.corner === 'se') {
              anchorX = box.x
              anchorY = box.y
              size = box.size + (dx + dy) / 2
            } else if (drag.corner === 'sw') {
              anchorX = box.x + box.size
              anchorY = box.y
              size = box.size + (dy - dx) / 2
            } else if (drag.corner === 'ne') {
              anchorX = box.x
              anchorY = box.y + box.size
              size = box.size + (dx - dy) / 2
            } else if (drag.corner === 'nw') {
              anchorX = box.x + box.size
              anchorY = box.y + box.size
              size = box.size - (dx + dy) / 2
            }
            let maxSize = Math.min(cropSource.width, cropSource.height)
            if (drag.corner === 'se') maxSize = Math.min(cropSource.width - anchorX, cropSource.height - anchorY)
            else if (drag.corner === 'sw') maxSize = Math.min(anchorX, cropSource.height - anchorY)
            else if (drag.corner === 'ne') maxSize = Math.min(cropSource.width - anchorX, anchorY)
            else if (drag.corner === 'nw') maxSize = Math.min(anchorX, anchorY)
            size = Math.max(minimumCropSize(cropSource), Math.min(maxSize, size))
            let x = anchorX
            let y = anchorY
            if (drag.corner === 'sw' || drag.corner === 'nw') x = anchorX - size
            if (drag.corner === 'ne' || drag.corner === 'nw') y = anchorY - size
            setCropBox({ x, y, size })
          }

          function onCropPointerEnd(event) {
            const drag = cropDragRef.current
            if (!drag || drag.pointerId !== event.pointerId) return
            cropDragRef.current = null
            try { drag.capture.releasePointerCapture(event.pointerId) } catch {}
          }

          function saveCroppedAvatar() {
            if (!cropSource || !cropBox || avatarBusy) return
            void run('avatar', async () => {
              const dataUrl = renderCroppedAvatarImage(cropSource, cropBox)
              await actions.saveAvatarImage(dataUrl)
              closeAvatarPicker()
              showNotice('success', t('avatar.updated'))
            })
          }

          function saveName(event) {
            if (event && event.preventDefault) event.preventDefault()
            const candidate = nameDraft.trim()
            if (!candidate) {
              showNotice('error', t('errors.INVALID_NAME'))
              return
            }
            void run('name', async () => {
              await actions.saveName(candidate)
              setEditingName(false)
              showNotice('success', t('status.nameUpdated'))
            })
          }

          function chooseFile(nextFile) {
            if (!nextFile) return
            fileRef.current = nextFile
            setFile(nextFile)
          }

          function clearFile() {
            fileRef.current = null
            setFile(null)
            if (fileInputRef.current) fileInputRef.current.value = ''
          }

          function submitText() {
            if (!accessReady) {
              showNotice('error', t('errors.ACCESS_NOT_GRANTED'))
              return
            }
            if (!selectedPeer) {
              showNotice('error', t('send.noPeer'))
              return
            }
            if (!text.trim()) {
              showNotice('error', t('send.textEmpty'))
              return
            }
            if (Array.from(text).length > limits.maxTextLength) {
              showNotice('error', t('send.tooLong', { max: limits.maxTextLength }))
              return
            }
            const peer = selectedPeer
            const value = text
            void run('text', async () => {
              await actions.sendText(peer.id, value)
              setText((current) => current === value ? '' : current)
              showNotice('success', t('send.offerSent', { name: peer.name }))
            })
          }

          function submitFile() {
            if (!accessReady) {
              showNotice('error', t('errors.ACCESS_NOT_GRANTED'))
              return
            }
            if (!selectedPeer) {
              showNotice('error', t('send.noPeer'))
              return
            }
            if (!file) {
              showNotice('error', t('send.noFile'))
              return
            }
            if (file.size > limits.maxFileBytes) {
              showNotice('error', t('send.fileTooLarge', { limit: formatBytes(limits.maxFileBytes) }))
              return
            }
            const peer = selectedPeer
            const chosen = file
            void run('file', async () => {
              await actions.sendFile(peer.id, chosen)
              if (fileRef.current === chosen) clearFile()
              showNotice('success', t('send.offerSent', { name: peer.name }))
            })
          }

          function acceptIncoming(item) {
            if (!accessReady) {
              showNotice('error', t('errors.ACCESS_NOT_GRANTED'))
              return
            }
            void run(`accept:${item.id}`, async () => {
              await actions.accept(item.id)
              showNotice('success', t(item.kind === 'file' ? 'inbox.acceptedFile' : 'inbox.acceptedText', { name: item.fromName }))
            })
          }

          function declineIncoming(item) {
            void run(`decline:${item.id}`, async () => {
              await actions.decline(item.id)
              showNotice('info', t('inbox.declined', { name: item.fromName }))
            })
          }

          function cancelOutgoing(item) {
            void run(`cancel:${item.id}`, async () => {
              await actions.cancel(item.id)
              showNotice('info', t('outbox.canceledToast'))
            })
          }

          function revealReceived(item) {
            void run(`reveal:${item.id}`, async () => {
              await actions.revealReceived(item.id)
              showNotice('success', t('inbox.revealOpened'))
            })
          }

          if (snapshot.loading && !data) {
            return h(
              'div',
              { className: 'ld-page ld-page-center' },
              h('style', null, PAGE_CSS),
              h('span', { className: 'ld-spinner ld-spinner-lg', 'aria-hidden': true }),
              h('p', null, t('common.loading')),
            )
          }

          if (!data) {
            return h(
              'div',
              { className: 'ld-page ld-page-center' },
              h('style', null, PAGE_CSS),
              h(Icon, { name: 'alert', size: 26 }),
              h('h2', null, t('page.title')),
              h('p', null, t('common.connectionError', { error: snapshot.error ? snapshot.error.message : t('common.unknownError') })),
              h(
                'button',
                {
                  type: 'button',
                  className: 'ld-btn ld-btn-primary ld-btn-sm',
                  disabled: !!busy.retry,
                  onClick: () => { void run('retry', () => store.refresh()) },
                },
                !!busy.retry ? h('span', { className: 'ld-spinner', 'aria-hidden': true }) : h(Icon, { name: 'refresh', size: 14 }),
                t('common.retry'),
              ),
            )
          }

          const self = data.self
          const server = data.server
          const warnings = []
          if (server.fatalError) warnings.push(t('warn.fatal', { error: server.fatalError.message }))
          if (server.httpError) warnings.push(warnText(server.httpError, server.configuredPort, 'http'))
          else if (!server.httpReady && !server.fatalError) warnings.push(t('warn.http.down'))
          // When TCP could not bind, discovery is intentionally not started;
          // the HTTP warning above already explains the whole outage.
          if (server.discoveryEnabled && (server.httpReady || server.discoveryReady || server.discoveryError)) {
            if (server.discoveryError) warnings.push(warnText(server.discoveryError, server.configuredUdpPort, 'discovery'))
            else if (!server.discoveryReady && !server.fatalError) warnings.push(t('warn.discovery.down'))
          }
          if (snapshot.error) {
            warnings.push(t('common.connectionError', { error: snapshot.error.message || String(snapshot.error) }))
          }

          const discoveryOff = !server.discoveryEnabled
          const discoveryActive = server.discoveryReady || discoveryOff
          const allReady = server.httpReady && discoveryActive && !server.fatalError
          const someReady = server.httpReady || (server.discoveryEnabled && server.discoveryReady)
          const dotClass = allReady && !discoveryOff ? 'ok' : someReady ? 'warn' : 'err'
          const statusLabel = discoveryOff
            ? (server.httpReady ? t('status.onlineReceiveOnly') : t('status.offline'))
            : allReady ? t('status.online') : someReady ? t('status.degraded') : t('status.offline')
          const canSendBase = server.httpReady && !server.fatalError && accessReady
          const textLength = Array.from(text).length
          const canSendText = canSendBase && !!selectedPeer && !!text.trim() && textLength <= limits.maxTextLength
          const fileTooLarge = !!file && file.size > limits.maxFileBytes
          const canSendFile = canSendBase && !!selectedPeer && !!file && !fileTooLarge
          const busyText = !!busy.text
          const busyFile = !!busy.file

          const warningsNode = warnings.length > 0
            ? h(
                'section',
                { className: 'ld-warnings', role: 'alert' },
                warnings.map((message, index) => h(
                  'div',
                  { className: 'ld-warning', key: index },
                  h(Icon, { name: 'alert', size: 17 }),
                  h('p', null, message),
                )),
              )
            : null

          const noticeNode = notice
            ? h(
                'div',
                {
                  className: `ld-notice ld-notice-${notice.kind}`,
                  role: notice.kind === 'error' ? 'alert' : 'status',
                  'aria-live': notice.kind === 'error' ? 'assertive' : 'polite',
                },
                h(Icon, { name: notice.kind === 'error' ? 'alert' : notice.kind === 'success' ? 'check' : 'transfer', size: 17 }),
                h('span', { className: 'ld-notice-text' }, notice.text),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ld-notice-close',
                    'aria-label': t('common.dismiss'),
                    title: t('common.dismiss'),
                    onClick: () => setNotice(null),
                  },
                  h(Icon, { name: 'x', size: 14 }),
                ),
              )
            : null

          let accessTitle = t('access.checkingTitle')
          let accessBody = t('access.checkingBody')
          const accessSteps = []
          const accessButtons = []
          let accessBlocked = false
          if (!accessReady) {
            const checking = !access.status || access.status === 'checking'
            if (!checking && access.platform === 'win32') {
              if (access.probeOk) {
                accessBlocked = access.reason === 'BLOCK_RULE' || access.status === 'blocked'
                accessTitle = t(accessBlocked ? 'access.winBlockedTitle' : 'access.winMissingTitle')
                accessBody = t(accessBlocked ? 'access.winBlockedBody' : 'access.winMissingBody')
              } else {
                accessTitle = t('access.winUnknownTitle')
                accessBody = t('access.winUnknownBody')
              }
              accessSteps.push(t('access.winStepAuto'), t('access.winStepManual'), t('access.winStepRecheck'))
              if (access.canAutoFix !== false) {
                accessButtons.push(accessButton(
                  'access-fix', t('access.autoFix'), t('access.fixing'), 'access-fix', 'check', 'ld-btn-primary', fixAccess,
                ))
              }
              if (access.canOpenSettings !== false) {
                accessButtons.push(accessButton(
                  'access-firewall', t('access.openFirewall'), t('access.openSettingsSent'), 'access-open', 'lock', 'ld-btn-secondary',
                  () => openAccessSettings('firewall'),
                ))
              }
              if (!access.probeOk) {
                accessButtons.push(accessButton(
                  'access-ack', t('access.iAllowed'), t('access.iAcknowledged'), 'access-ack', 'check', 'ld-btn-secondary', acknowledgeAccess,
                ))
              }
              accessButtons.push(accessButton(
                'access-check', t('access.checkAgain'), t('access.checking'), 'access-check', 'refresh', 'ld-btn-secondary', checkAccess,
              ))
            } else if (!checking && access.platform === 'darwin') {
              accessBlocked = access.status === 'blocked' || access.firewallState === 2
              if (accessBlocked) {
                accessTitle = t('access.macBlockedTitle')
                accessBody = t('access.macBlockedBody')
                accessSteps.push(t('access.macStepFirewall'))
              } else if (access.probeOk) {
                accessTitle = t('access.macTitle')
                accessBody = t('access.macBody')
                accessSteps.push(t('access.macStepLocal'), t('access.macStepFirewall'), t('access.macStepConfirm'))
              } else {
                accessTitle = t('access.macUnknownTitle')
                accessBody = t('access.macUnknownBody')
                accessSteps.push(t('access.macStepLocal'), t('access.macStepFirewall'), t('access.macStepConfirm'))
              }
              if (!accessBlocked) {
                accessButtons.push(accessButton(
                  'access-local', t('access.openLocalNetwork'), t('access.openSettingsSent'), 'access-open', 'lock', 'ld-btn-primary',
                  () => openAccessSettings('localNetwork'),
                ))
              }
              accessButtons.push(accessButton(
                'access-firewall', t('access.openFirewall'), t('access.openSettingsSent'), 'access-open', 'lock', 'ld-btn-secondary',
                () => openAccessSettings('firewall'),
              ))
              if (!accessBlocked) {
                accessButtons.push(accessButton(
                  'access-ack', t('access.iAllowed'), t('access.iAcknowledged'), 'access-ack', 'check', 'ld-btn-secondary', acknowledgeAccess,
                ))
              }
              accessButtons.push(accessButton(
                'access-check', t('access.checkAgain'), t('access.checking'), 'access-check', 'refresh', 'ld-btn-secondary', checkAccess,
              ))
            } else if (!checking) {
              accessTitle = t('access.genericTitle')
              accessBody = t('access.genericBody')
              accessSteps.push(t('access.genericStep'))
              accessButtons.push(accessButton(
                'access-ack', t('access.iAllowed'), t('access.iAcknowledged'), 'access-ack', 'check', 'ld-btn-primary', acknowledgeAccess,
              ))
              accessButtons.push(accessButton(
                'access-check', t('access.checkAgain'), t('access.checking'), 'access-check', 'refresh', 'ld-btn-secondary', checkAccess,
              ))
            }
          }

          const accessNode = !accessReady
            ? h(
                'section',
                {
                  className: 'ld-card ld-access' + (accessBlocked ? ' ld-access-blocked' : ''),
                  'aria-labelledby': 'ld-access-title',
                },
                h(
                  'div',
                  { className: 'ld-access-head' },
                  h(
                    'span',
                    { className: 'ld-access-icon', 'aria-hidden': true },
                    h(Icon, { name: accessBlocked ? 'alert' : 'lock', size: 20 }),
                  ),
                  h(
                    'div',
                    { className: 'ld-access-body' },
                    h('div', { className: 'ld-overline' }, t('access.eyebrow')),
                    h('h2', { className: 'ld-h2', id: 'ld-access-title' }, accessTitle),
                    h('p', { className: 'ld-access-copy' }, accessBody),
                    accessSteps.length > 0
                      ? h('ol', { className: 'ld-access-steps' }, accessSteps.map((step, index) => h('li', { key: index }, step)))
                      : null,
                    accessButtons.length > 0 ? h('div', { className: 'ld-access-actions' }, accessButtons) : null,
                  ),
                ),
              )
            : null

          const cropDisplayScale = cropSource
            ? Math.min(4, 420 / cropSource.width, 300 / cropSource.height)
            : 1
          const cropDisplayWidth = cropSource ? Math.max(1, Math.round(cropSource.width * cropDisplayScale)) : 0
          const avatarPickerContent = cropSource && cropBox
            ? h(
                React.Fragment,
                null,
                h('div', { className: 'ld-avatar-picker-title' }, t('avatar.cropTitle')),
                h('p', { className: 'ld-avatar-hint', style: { margin: 0 } }, t('avatar.cropHint')),
                h(
                  'div',
                  { className: 'ld-avatar-crop-stage' },
                  h(
                    'div',
                    {
                      ref: cropImageRef,
                      className: 'ld-avatar-crop-image',
                      role: 'img',
                      'aria-label': t('avatar.cropPreview'),
                      style: {
                        width: `${cropDisplayWidth}px`,
                        aspectRatio: `${cropSource.width} / ${cropSource.height}`,
                      },
                      onPointerMove: onCropPointerMove,
                      onPointerUp: onCropPointerEnd,
                      onPointerCancel: onCropPointerEnd,
                    },
                    h('img', { src: cropSource.url, alt: '', draggable: false }),
                    h(
                      'div',
                      {
                        className: 'ld-avatar-crop-box',
                        style: {
                          left: `${cropBox.x / cropSource.width * 100}%`,
                          top: `${cropBox.y / cropSource.height * 100}%`,
                          width: `${cropBox.size / cropSource.width * 100}%`,
                          height: `${cropBox.size / cropSource.height * 100}%`,
                        },
                        onPointerDown: onCropBoxPointerDown,
                      },
                      h('span', { className: 'ld-avatar-crop-grid ld-avatar-crop-grid-v', style: { left: '33.333%' } }),
                      h('span', { className: 'ld-avatar-crop-grid ld-avatar-crop-grid-v', style: { left: '66.666%' } }),
                      h('span', { className: 'ld-avatar-crop-grid ld-avatar-crop-grid-h', style: { top: '33.333%' } }),
                      h('span', { className: 'ld-avatar-crop-grid ld-avatar-crop-grid-h', style: { top: '66.666%' } }),
                      ['nw', 'ne', 'sw', 'se'].map((corner) => h('span', {
                        key: corner,
                        className: `ld-avatar-crop-handle ld-avatar-crop-handle-${corner}`,
                        'aria-hidden': true,
                        onPointerDown: (event) => onCropHandlePointerDown(event, corner),
                      })),
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'ld-avatar-crop-toolbar' },
                  h('span', { className: 'ld-avatar-hint' }, avatarBusy ? t('common.working') : t('avatar.storageHint')),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-btn ld-btn-secondary ld-btn-sm',
                      disabled: avatarBusy,
                      onClick: resetAvatarCrop,
                    },
                    t('avatar.resetCrop'),
                  ),
                ),
                h(
                  'div',
                  { className: 'ld-avatar-picker-foot', style: { justifyContent: 'flex-end' } },
                  h(
                    'div',
                    { className: 'ld-actions ld-actions-nowrap' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'ld-btn ld-btn-secondary ld-btn-sm',
                        disabled: avatarBusy,
                        onClick: closeAvatarPicker,
                      },
                      t('common.cancel'),
                    ),
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'ld-btn ld-btn-primary ld-btn-sm',
                        disabled: avatarBusy,
                        onClick: saveCroppedAvatar,
                      },
                      avatarBusy ? h('span', { className: 'ld-spinner', 'aria-hidden': true }) : h(Icon, { name: 'check', size: 14 }),
                      t('avatar.saveAvatar'),
                    ),
                  ),
                ),
              )
            : h(
                React.Fragment,
                null,
                h('div', { className: 'ld-avatar-picker-title' }, t('avatar.choose')),
                h(
                  'div',
                  { className: 'ld-avatar-options' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-avatar-option ld-avatar-option-initials'
                        + (!self.avatarImage && self.avatar === '' ? ' ld-avatar-option-selected' : ''),
                      'aria-label': t('avatar.initials'),
                      'aria-pressed': !self.avatarImage && self.avatar === '',
                      disabled: avatarBusy,
                      onClick: () => chooseAvatar(''),
                    },
                    initials(self.name),
                  ),
                  AVATAR_CHOICES.map((emoji) => h(
                    'button',
                    {
                      key: emoji,
                      type: 'button',
                      className: 'ld-avatar-option'
                        + (!self.avatarImage && self.avatar === emoji ? ' ld-avatar-option-selected' : ''),
                      'aria-label': t('avatar.chooseAria', { emoji }),
                      'aria-pressed': !self.avatarImage && self.avatar === emoji,
                      disabled: avatarBusy,
                      onClick: () => chooseAvatar(emoji),
                    },
                    emoji,
                  )),
                ),
                h(
                  'div',
                  { className: 'ld-avatar-upload-row' },
                  h(
                    'label',
                    {
                      className: 'ld-avatar-upload'
                        + (self.avatarImage ? ' ld-avatar-upload-selected' : '')
                        + (avatarBusy ? ' ld-avatar-upload-disabled' : ''),
                    },
                    h('input', {
                      ref: avatarInputRef,
                      type: 'file',
                      accept: 'image/png,image/jpeg,image/webp',
                      className: 'ld-visually-hidden',
                      disabled: avatarBusy,
                      onChange: chooseAvatarImageFile,
                    }),
                    h(Icon, { name: 'upload', size: 14 }),
                    t('avatar.uploadImage'),
                  ),
                  h('span', { className: 'ld-avatar-hint' }, t('avatar.uploadHint')),
                ),
                h(
                  'div',
                  { className: 'ld-avatar-picker-foot' },
                  h(
                    'span',
                    { className: 'ld-avatar-hint' },
                    avatarBusy ? t('common.working') : t('avatar.storageHint'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-btn ld-btn-secondary ld-btn-sm',
                      disabled: avatarBusy,
                      onClick: closeAvatarPicker,
                    },
                    t('common.cancel'),
                  ),
                ),
              )

          const avatarPicker = editingAvatar && !editingName
            ? h(
                'div',
                { className: 'ld-avatar-picker', role: 'group', 'aria-label': t('avatar.choose') },
                avatarPickerContent,
              )
            : null

          const selfNode = h(
            'section',
            { className: 'ld-card ld-self', 'aria-label': t('status.deviceTitle') },
            h(
              'button',
              {
                type: 'button',
                className: 'ld-avatar-button',
                title: t('avatar.change'),
                'aria-label': t('avatar.change'),
                'aria-expanded': editingAvatar,
                onClick: startAvatarEdit,
              },
              h(Avatar, { name: self.name, avatar: self.avatar, avatarImage: self.avatarImage, className: 'ld-avatar-lg' }),
            ),
            h(
              'div',
              { className: 'ld-self-body' },
              editingName
                ? h(
                    'form',
                    { className: 'ld-name-form', onSubmit: saveName },
                    h('label', { className: 'ld-label', htmlFor: 'ld-name-input' }, t('status.renameLabel')),
                    h(
                      'div',
                      { className: 'ld-name-row' },
                      h('input', {
                        id: 'ld-name-input',
                        className: 'ld-input',
                        value: nameDraft,
                        maxLength: 48,
                        autoFocus: true,
                        'aria-label': t('status.renameLabel'),
                        onChange: (event) => setNameDraft(event.target.value),
                        onKeyDown: (event) => {
                          if (event.key === 'Escape') {
                            event.preventDefault()
                            setEditingName(false)
                          }
                        },
                      }),
                      h(
                        'button',
                        { type: 'submit', className: 'ld-btn ld-btn-primary ld-btn-sm', disabled: !!busy.name },
                        !!busy.name ? h('span', { className: 'ld-spinner', 'aria-hidden': true }) : h(Icon, { name: 'check', size: 14 }),
                        t('status.saveName'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ld-btn ld-btn-secondary ld-btn-sm',
                          disabled: !!busy.name,
                          onClick: () => setEditingName(false),
                        },
                        t('common.cancel'),
                      ),
                    ),
                  )
                : h(
                    'div',
                    { className: 'ld-self-head' },
                    h(
                      'div',
                      { style: { minWidth: 0 } },
                      h('div', { className: 'ld-overline' }, t('status.local')),
                      h('div', { className: 'ld-self-name' }, self.name),
                    ),
                    h(
                      'div',
                      { className: 'ld-self-actions' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ld-btn ld-btn-secondary ld-btn-sm',
                          title: t('avatar.change'),
                          'aria-label': t('avatar.change'),
                          'aria-expanded': editingAvatar,
                          onClick: startAvatarEdit,
                        },
                        h(Icon, { name: 'smile', size: 14 }),
                        t('avatar.change'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'ld-btn ld-btn-secondary ld-btn-sm',
                          title: t('status.rename'),
                          'aria-label': t('status.rename'),
                          onClick: startNameEdit,
                        },
                        h(Icon, { name: 'edit', size: 14 }),
                        t('status.rename'),
                      ),
                    ),
                  ),
              avatarPicker,
              h(
                'div',
                { className: 'ld-self-meta' },
                h('span', { className: 'ld-status-inline' }, h('span', { className: `ld-dot ld-dot-${dotClass}` }), statusLabel),
                h('span', null, `${t('status.addresses')} · ${self.addresses.length ? self.addresses.join('  /  ') : t('status.noAddresses')}`),
                h('span', null, t('status.port', { port: server.port })),
              ),
              h(
                'div',
                { className: 'ld-dir' },
                h(Icon, { name: 'folder', size: 15 }),
                h('span', null, t('status.downloadDir')),
                h('code', { title: self.downloadDir }, self.downloadDir),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'ld-link',
                    onClick: () => { void handleCopy(self.downloadDir, 'common.pathCopied') },
                  },
                  h(Icon, { name: 'copy', size: 12 }),
                  t('common.copyPath'),
                ),
              ),
            ),
          )

          const nearbyNode = h(
            'section',
            { className: 'ld-nearby', 'aria-labelledby': 'ld-nearby-title' },
            h(
              'div',
              { className: 'ld-section-head' },
              h(
                'div',
                null,
                h('h2', { className: 'ld-h2', id: 'ld-nearby-title' }, t('nearby.title')),
                h(
                  'p',
                  { className: 'ld-sub' },
                  discoveryOff ? t('nearby.discoveryOffShort') : peers.length > 0 ? t('nearby.count', { count: peers.length }) : '',
                ),
              ),
              server.discoveryEnabled
                ? h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-btn ld-btn-secondary ld-btn-sm',
                      disabled: !!busy.refresh || !server.discoveryReady,
                      onClick: refreshPeers,
                    },
                    !!busy.refresh
                      ? h('span', { className: 'ld-spinner', 'aria-hidden': true })
                      : h(Icon, { name: 'refresh', size: 14 }),
                    !!busy.refresh ? t('nearby.searching') : t('nearby.refresh'),
                  )
                : null,
            ),
            peers.length > 0
              ? h(
                  'div',
                  { className: 'ld-peers' },
                  peers.map((peer) => {
                    const selected = selectedPeer && selectedPeer.id === peer.id
                    return h(
                      'button',
                      {
                        key: peer.id,
                        type: 'button',
                        className: 'ld-peer' + (selected ? ' ld-peer-selected' : ''),
                        'aria-pressed': !!selected,
                        'aria-label': t('nearby.selectAria', { name: peer.name }),
                        onClick: () => setTargetId(peer.id),
                      },
                      h(Avatar, { name: peer.name, avatar: peer.avatar, avatarImage: peer.avatarImage }),
                      h(
                        'span',
                        { className: 'ld-peer-body' },
                        h(
                          'span',
                          { className: 'ld-peer-name-row' },
                          h('span', { className: 'ld-peer-name' }, peer.name),
                          peer.lastTransferAt
                            ? h(
                                'span',
                                { className: 'ld-recent-pill', title: formatTime(peer.lastTransferAt, locale) },
                                t('nearby.recentTransfer'),
                              )
                            : null,
                        ),
                        h(
                          'span',
                          { className: 'ld-peer-meta' },
                          h('span', { className: 'ld-dot ld-dot-ok ld-dot-sm' }),
                          peer.address,
                        ),
                      ),
                      h(
                        'span',
                        { className: 'ld-peer-check' },
                        selected ? h(Icon, { name: 'check', size: 15 }) : null,
                      ),
                    )
                  }),
                )
              : h(
                  'div',
                  { className: 'ld-empty' },
                  h(RadarArt),
                  h(
                    'div',
                    null,
                    h('h3', { className: 'ld-h3' }, t(discoveryOff ? 'nearby.discoveryOffTitle' : 'nearby.emptyTitle')),
                    h('p', { className: 'ld-sub ld-empty-copy' }, t(discoveryOff ? 'nearby.discoveryOff' : 'nearby.emptyBody')),
                  ),
                ),
          )

          const textPanel = h(
            'div',
            {
              className: 'ld-tab-panel',
              id: 'ld-panel-text',
              role: 'tabpanel',
              'aria-labelledby': 'ld-tab-text',
            },
            h('label', { htmlFor: 'ld-message', className: 'ld-label' }, t('send.textLabel')),
            h('textarea', {
              id: 'ld-message',
              className: 'ld-textarea',
              rows: 6,
              value: text,
              maxLength: limits.maxTextLength || undefined,
              placeholder: t('send.textPlaceholder'),
              onChange: (event) => setText(event.target.value),
              onKeyDown: (event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault()
                  if (!busyRef.current.text && canSendText) submitText()
                }
              },
            }),
            h(
              'div',
              { className: 'ld-field-foot' },
              h('p', { className: 'ld-sub', id: 'ld-text-hint' }, t('send.textHint')),
              h(
                'span',
                { className: 'ld-counter' + (textLength > limits.maxTextLength ? ' ld-counter-over' : '') },
                `${textLength} / ${limits.maxTextLength}`,
              ),
            ),
            h(
              'div',
              { className: 'ld-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'ld-btn ld-btn-primary',
                  disabled: !canSendText || busyText,
                  title: !accessReady ? t('access.requiredShort') : undefined,
                  onClick: submitText,
                },
                busyText ? h('span', { className: 'ld-spinner', 'aria-hidden': true }) : h(Icon, { name: 'send', size: 15 }),
                t('send.textAction'),
              ),
            ),
          )

          const filePanel = h(
            'div',
            {
              className: 'ld-tab-panel',
              id: 'ld-panel-file',
              role: 'tabpanel',
              'aria-labelledby': 'ld-tab-file',
            },
            file
              ? h(
                  'div',
                  { className: 'ld-file-card' },
                  h('span', { className: 'ld-file-glyph' }, h(Icon, { name: 'file', size: 21 })),
                  h(
                    'div',
                    { className: 'ld-file-info' },
                    h('strong', { title: file.name }, file.name),
                    h('span', null, `${formatBytes(file.size)} · ${file.type || 'application/octet-stream'}`),
                    fileTooLarge
                      ? h('span', { id: 'ld-file-limit', className: 'ld-file-error' }, t('send.fileTooLarge', { limit: formatBytes(limits.maxFileBytes) }))
                      : null,
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-icon-btn',
                      title: t('send.removeFile'),
                      'aria-label': t('send.removeFile'),
                      onClick: clearFile,
                    },
                    h(Icon, { name: 'x', size: 16 }),
                  ),
                )
              : null,
            h(
              'label',
              {
                className: 'ld-drop' + (dragOver ? ' ld-dragover' : ''),
                onDragEnter: (event) => {
                  event.preventDefault()
                  setDragOver(true)
                },
                onDragOver: (event) => {
                  event.preventDefault()
                  if (event.dataTransfer) {
                    try { event.dataTransfer.dropEffect = 'copy' } catch {}
                  }
                  if (!dragOver) setDragOver(true)
                },
                onDragLeave: () => setDragOver(false),
                onDrop: (event) => {
                  event.preventDefault()
                  setDragOver(false)
                  const dropped = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]
                  if (dropped) chooseFile(dropped)
                },
              },
              h('input', {
                ref: fileInputRef,
                id: 'ld-file-input',
                type: 'file',
                className: 'ld-visually-hidden',
                onChange: (event) => {
                  const next = event.target.files && event.target.files[0]
                  if (next) chooseFile(next)
                },
              }),
              h(Icon, { name: 'upload', size: 26 }),
              h('strong', null, file ? t('send.changeFile') : t('send.fileTitle')),
              h('span', { className: 'ld-sub' }, t('send.fileHint')),
            ),
            h(
              'div',
              { className: 'ld-actions' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'ld-btn ld-btn-primary',
                  disabled: !canSendFile || busyFile,
                  title: !accessReady ? t('access.requiredShort') : undefined,
                  'aria-describedby': fileTooLarge ? 'ld-file-limit' : undefined,
                  onClick: submitFile,
                },
                busyFile ? h('span', { className: 'ld-spinner', 'aria-hidden': true }) : h(Icon, { name: 'send', size: 15 }),
                busyFile ? t('send.working') : t('send.fileAction'),
              ),
            ),
          )

          const sendNode = h(
            'section',
            { className: 'ld-card ld-send', 'aria-labelledby': 'ld-send-title' },
            h(
              'div',
              { className: 'ld-card-head' },
              h(
                'div',
                { style: { minWidth: 0 } },
                h('h2', { className: 'ld-h2', id: 'ld-send-title' }, t('send.title')),
                h(
                  'p',
                  { className: 'ld-sub' },
                  selectedPeer ? t('nearby.selected', { name: selectedPeer.name }) : t('nearby.chooseHint'),
                ),
              ),
              h(
                'div',
                { className: 'ld-tabs', role: 'tablist', 'aria-label': t('send.title') },
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'tab',
                    id: 'ld-tab-text',
                    'aria-selected': tab === 'text',
                    'aria-controls': 'ld-panel-text',
                    className: 'ld-tab' + (tab === 'text' ? ' ld-tab-active' : ''),
                    onClick: () => setTab('text'),
                  },
                  h(Icon, { name: 'text', size: 14 }),
                  t('send.tabText'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    role: 'tab',
                    id: 'ld-tab-file',
                    'aria-selected': tab === 'file',
                    'aria-controls': 'ld-panel-file',
                    className: 'ld-tab' + (tab === 'file' ? ' ld-tab-active' : ''),
                    onClick: () => setTab('file'),
                  },
                  h(Icon, { name: 'file', size: 14 }),
                  t('send.tabFile'),
                ),
              ),
            ),
            tab === 'text' ? textPanel : filePanel,
          )

          const pendingList = pending.map((item) => {
            const isText = item.kind === 'text'
            const acceptingKey = `accept:${item.id}`
            const decliningKey = `decline:${item.id}`
            const seconds = Math.max(0, Math.ceil((item.expiresAt - Date.now()) / 1000))
            return h(
              'article',
              { className: 'ld-request', key: item.id },
              h(
                'div',
                { className: 'ld-request-head' },
                h(Avatar, {
                  name: item.fromName,
                  avatar: item.fromAvatar,
                  avatarImage: item.fromAvatarImage,
                  className: 'ld-avatar-sm',
                }),
                h(
                  'span',
                  { className: 'ld-kind' + (isText ? ' ld-kind-text' : '') },
                  h(Icon, { name: isText ? 'text' : 'file', size: 12 }),
                  isText ? t('inbox.textKind') : t('inbox.fileKind'),
                ),
                h('span', { className: 'ld-request-from' }, t('inbox.from', { name: item.fromName })),
                h('time', { className: 'ld-time' }, formatTime(item.createdAt, locale)),
              ),
              isText
                ? h('div', { className: 'ld-pending-text' }, item.text)
                : h(
                    'div',
                    { className: 'ld-file-brief' },
                    h('span', { className: 'ld-file-glyph ld-file-glyph-sm' }, h(Icon, { name: 'file', size: 18 })),
                    h(
                      'div',
                      { className: 'ld-file-info' },
                      h('strong', { title: item.name }, item.name),
                      h('span', null, formatBytes(item.size)),
                    ),
                  ),
              h(
                'div',
                { className: 'ld-request-foot' },
                h('span', { className: 'ld-expiry' }, t('inbox.expires', { seconds })),
                h(
                  'div',
                  { className: 'ld-actions ld-actions-nowrap' },
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-btn ld-btn-secondary ld-btn-sm ld-btn-danger-text',
                      disabled: !!busy[decliningKey] || !!busy[acceptingKey],
                      onClick: () => declineIncoming(item),
                    },
                    t('inbox.decline'),
                  ),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-btn ld-btn-primary ld-btn-sm',
                      disabled: !!busy[acceptingKey] || !!busy[decliningKey] || !accessReady,
                      title: !accessReady ? t('access.requiredShort') : undefined,
                      onClick: () => acceptIncoming(item),
                    },
                    !!busy[acceptingKey] ? h('span', { className: 'ld-spinner', 'aria-hidden': true }) : null,
                    !!busy[acceptingKey] ? t('inbox.accepting') : t('inbox.accept'),
                  ),
                ),
              ),
            )
          })

          const pendingNode = h(
            'section',
            {
              className: 'ld-card ld-pending' + (pending.length === 0 ? ' ld-pending-empty' : ''),
              'aria-labelledby': 'ld-pending-title',
            },
            h(
              'div',
              { className: 'ld-card-head' },
              h(
                'div',
                null,
                h('h2', { className: 'ld-h2', id: 'ld-pending-title' }, t('inbox.pendingTitle')),
                pending.length > 0 ? h('p', { className: 'ld-sub' }, t('inbox.pendingCount', { count: pending.length })) : null,
              ),
            ),
            pending.length > 0
              ? h('div', { className: 'ld-requests' }, pendingList)
              : h('div', { className: 'ld-quiet' }, h(Icon, { name: 'inbox', size: 19 }), h('span', null, t('inbox.pendingEmpty'))),
          )

          const activeNode = activeIncoming.length > 0
            ? h(
                'section',
                { className: 'ld-card', 'aria-labelledby': 'ld-active-title' },
                h('h2', { className: 'ld-h2', id: 'ld-active-title' }, t('inbox.activeTitle')),
                activeIncoming.map((item) => {
                  const waiting = item.status === 'accepted'
                  const progress = waiting ? 0 : item.progress || 0
                  return h(
                    'article',
                    { className: 'ld-active', key: item.id },
                    h(
                      'div',
                      { className: 'ld-file-brief' },
                      h('span', { className: 'ld-file-glyph ld-file-glyph-sm' }, h(Icon, { name: 'file', size: 18 })),
                      h(
                        'div',
                        { className: 'ld-file-info' },
                        h('strong', { title: item.name }, item.name),
                        h('span', null, `${formatBytes(item.size)} · ${t('inbox.from', { name: item.fromName })}`),
                      ),
                    ),
                    h('div', { className: 'ld-progress-meta' }, waiting ? t('inbox.waitingUpload') : t('inbox.receiving', { progress })),
                    h(
                      'div',
                      {
                        className: 'ld-progress',
                        role: 'progressbar',
                        'aria-label': `${t('inbox.activeTitle')} ${item.name}`,
                        'aria-valuemin': 0,
                        'aria-valuemax': 100,
                        'aria-valuenow': progress,
                      },
                      h('span', { className: 'ld-progress-fill', style: { width: `${progress}%` } }),
                    ),
                  )
                }),
              )
            : null

          const noticesNode = incomingNotices.length > 0
            ? h(
                'section',
                { className: 'ld-card ld-events', 'aria-labelledby': 'ld-events-title' },
                h('h2', { className: 'ld-h2', id: 'ld-events-title' }, t('inbox.noticesTitle')),
                incomingNotices.map((item) => h(
                  'div',
                  { className: 'ld-event', key: item.id },
                  h(Icon, { name: 'x', size: 14 }),
                  h('span', null, noticeText(item)),
                )),
              )
            : null

          const failuresNode = incomingFailures.length > 0
            ? h(
                'section',
                { className: 'ld-card ld-failures', 'aria-labelledby': 'ld-failures-title' },
                h('h2', { className: 'ld-h2', id: 'ld-failures-title' }, t('inbox.failuresTitle')),
                incomingFailures.map((item) => h(
                  'div',
                  { className: 'ld-failure', key: item.id },
                  h(Icon, { name: 'alert', size: 16 }),
                  h(
                    'div',
                    { style: { minWidth: 0 } },
                    h('strong', null, item.name || t('inbox.textKind')),
                    h(
                      'p',
                      null,
                      t('inbox.failureMeta', {
                        name: item.fromName,
                        error: errorText({ code: item.errorCode, message: item.error }, data),
                      }),
                    ),
                  ),
                )),
              )
            : null

          const receivedList = received.map((item) => {
            if (item.kind === 'text') {
              return h(
                'article',
                { className: 'ld-received-item', key: item.id },
                h(
                  'div',
                  { className: 'ld-received-head' },
                  h('span', { className: 'ld-kind ld-kind-text' }, h(Icon, { name: 'text', size: 12 }), t('inbox.textKind')),
                  h('span', { className: 'ld-received-meta' }, `${t('inbox.from', { name: item.fromName })} · ${formatTime(item.receivedAt, locale)}`),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-link',
                      'aria-label': t('inbox.copyText'),
                      onClick: () => { void handleCopy(item.text, 'common.copied') },
                    },
                    h(Icon, { name: 'copy', size: 13 }),
                    t('common.copy'),
                  ),
                ),
                h('div', { className: 'ld-received-text' }, item.text),
              )
            }
            return h(
              'article',
              { className: 'ld-received-item', key: item.id },
              h(
                'div',
                { className: 'ld-file-item' },
                h('span', { className: 'ld-file-glyph' }, h(Icon, { name: 'file', size: 20 })),
                h(
                  'div',
                  { className: 'ld-file-info' },
                  h('strong', { title: item.name }, item.name),
                  h(
                    'span',
                    { className: 'ld-received-meta' },
                    `${formatBytes(item.size)} · ${t('inbox.from', { name: item.fromName })} · ${formatTime(item.receivedAt, locale)}`,
                  ),
                  h('code', { className: 'ld-saved-path', title: item.savedPath }, item.savedPath),
                ),
                h(
                  'div',
                  { className: 'ld-file-actions' },
                  item.savedPath
                    ? h(
                        'button',
                        {
                          type: 'button',
                          className: 'ld-btn ld-btn-secondary ld-btn-sm',
                          disabled: !!busy[`reveal:${item.id}`],
                          onClick: () => revealReceived(item),
                        },
                        !!busy[`reveal:${item.id}`]
                          ? h('span', { className: 'ld-spinner', 'aria-hidden': true })
                          : h(Icon, { name: 'folder', size: 14 }),
                        !!busy[`reveal:${item.id}`] ? t('inbox.revealing') : t('inbox.revealFile'),
                      )
                    : null,
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'ld-icon-btn',
                      title: t('inbox.copyPath'),
                      'aria-label': t('inbox.copyPath'),
                      onClick: () => { void handleCopy(item.savedPath, 'common.pathCopied') },
                    },
                    h(Icon, { name: 'copy', size: 16 }),
                  ),
                ),
              ),
            )
          })

          const inboxNode = h(
            'section',
            { className: 'ld-card ld-inbox', 'aria-labelledby': 'ld-inbox-title' },
            h('div', { className: 'ld-card-head' }, h('h2', { className: 'ld-h2', id: 'ld-inbox-title' }, t('inbox.receivedTitle'))),
            received.length > 0
              ? h('div', { className: 'ld-received' }, receivedList)
              : h('div', { className: 'ld-quiet' }, h(Icon, { name: 'inbox', size: 19 }), h('span', null, t('inbox.receivedEmpty'))),
          )

          const outboxList = outgoing.map((item) => {
            let statusText = ''
            if (item.status === 'preparing') statusText = t('outbox.preparing', { progress: item.progress || 0 })
            else if (item.status === 'waiting') statusText = t('outbox.waiting')
            else if (item.status === 'uploading') statusText = t('outbox.uploading', { progress: item.progress || 0 })
            else if (item.status === 'sent') statusText = t('outbox.sent')
            else if (item.status === 'declined') statusText = t('outbox.declined')
            else if (item.status === 'canceled') statusText = t('outbox.canceled')
            else if (item.status === 'expired') statusText = t('outbox.expired')
            else if (item.status === 'failed') {
              statusText = t('outbox.failed', { error: errorText({ code: item.errorCode, message: item.error }, data) })
            } else statusText = String(item.status)
            const inProgress = item.status === 'preparing' || item.status === 'uploading'
            const statusClass = item.status === 'failed' ? ' ld-status-err' : item.status === 'sent' ? ' ld-status-ok' : ''
            const cancelKey = `cancel:${item.id}`
            return h(
              'article',
              { className: 'ld-out-item', key: item.id },
              h(
                'div',
                { className: 'ld-out-head' },
                h(
                  'span',
                  { className: 'ld-kind' + (item.kind === 'text' ? ' ld-kind-text' : '') },
                  h(Icon, { name: item.kind === 'text' ? 'text' : 'file', size: 12 }),
                  item.kind === 'text' ? t('inbox.textKind') : t('inbox.fileKind'),
                ),
                h('span', { className: 'ld-out-peer' }, t('outbox.to', { name: item.peerName })),
                h('time', { className: 'ld-time' }, formatTime(item.createdAt, locale)),
              ),
              h(
                'div',
                { className: 'ld-out-name' },
                item.kind === 'file'
                  ? h(
                      'span',
                      { className: 'ld-out-file' },
                      h(Icon, { name: 'file', size: 13 }),
                      h('strong', { title: item.name }, item.name),
                      h('span', { className: 'ld-size' }, formatBytes(item.size)),
                    )
                  : h('span', { className: 'ld-out-preview', title: item.textPreview }, item.textPreview || '—'),
              ),
              inProgress
                ? h(
                    'div',
                    {
                      className: 'ld-progress',
                      role: 'progressbar',
                      'aria-label': `${t('outbox.title')} ${item.name || item.textPreview || ''}`,
                      'aria-valuemin': 0,
                      'aria-valuemax': 100,
                      'aria-valuenow': item.progress || 0,
                    },
                    h('span', { className: 'ld-progress-fill', style: { width: `${item.progress || 0}%` } }),
                  )
                : null,
              h(
                'div',
                { className: 'ld-out-foot' },
                h('span', { className: 'ld-out-status' + statusClass }, statusText),
                item.status === 'waiting'
                  ? h(
                      'button',
                      {
                        type: 'button',
                        className: 'ld-link',
                        disabled: !!busy[cancelKey],
                        onClick: () => cancelOutgoing(item),
                      },
                      t('outbox.cancel'),
                    )
                  : null,
              ),
            )
          })

          const outboxNode = h(
            'section',
            { className: 'ld-card ld-outbox', 'aria-labelledby': 'ld-outbox-title' },
            h('div', { className: 'ld-card-head' }, h('h2', { className: 'ld-h2', id: 'ld-outbox-title' }, t('outbox.title'))),
            outgoing.length > 0
              ? h('div', { className: 'ld-outbox-list' }, outboxList)
              : h('div', { className: 'ld-quiet' }, h(Icon, { name: 'send', size: 18 }), h('span', null, t('outbox.empty'))),
          )

          const receiveTopNode = h(
            'div',
            { className: 'ld-receive-top' },
            pendingNode,
            activeNode,
            noticesNode,
            failuresNode,
          )
          const workspaceNode = h(
            'div',
            { className: 'ld-workspace' },
            sendNode,
            receiveTopNode,
            outboxNode,
            inboxNode,
          )

          return h(
            'div',
            {
              className: 'ld-page',
              onDragOver: (event) => {
                const types = event.dataTransfer && event.dataTransfer.types
                if (types && Array.from(types).includes('Files')) event.preventDefault()
              },
              onDrop: (event) => {
                const types = event.dataTransfer && event.dataTransfer.types
                if (types && Array.from(types).includes('Files')) event.preventDefault()
              },
            },
            h('style', null, PAGE_CSS),
            h(
              'div',
              {
                className: 'ld-visually-hidden',
                role: 'status',
                'aria-live': 'polite',
                'aria-atomic': 'true',
              },
              announcement ? h('span', { key: announcement.id }, announcement.text) : null,
            ),
            h(
              'div',
              { className: 'ld-shell' },
              h(
                'header',
                { className: 'ld-header' },
                h(
                  'div',
                  null,
                  h('div', { className: 'ld-kicker' }, t('page.kicker')),
                  h('h1', { className: 'ld-title' }, t('page.title')),
                  h('p', { className: 'ld-subtitle' }, t('page.subtitle')),
                ),
              ),
              noticeNode,
              warningsNode,
              accessNode,
              selfNode,
              nearbyNode,
              workspaceNode,
              h('p', { className: 'ld-footer-note' }, h(Icon, { name: 'lock', size: 14 }), h('span', null, t('page.footer'))),
            ),
          )
        }

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, LanDropPage))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 20,
          label: () => t('nav.title'),
          locale: NS,
        }, NavIcon))

        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: PANEL_ID,
          order: 20,
          locale: NS,
        }, NavTrailing))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'lan-drop.incoming',
          order: 30,
        }, IncomingNotice))
      },
    }
  },
})
