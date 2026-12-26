# RELEASE-205 视野缩放修复

父候选为 `EMOTE-001 B3`，不覆写其冻结字节。`view-lock.cjs` 导出 `patchRuntime` 与 `stripRuntime`；补丁必须能逐字还原父 runtime，并验证幂等与 JavaScript 语法。

旧普通 canvas 滚轮监听仍将 `camZoom` 改成 0.5–4，虽然 V 全图入口已经移除。此层使正常离线／联机／观战的滚轮不再改变缩放，默认保持 2.2；入口、resize 与死亡镜头恢复也走相同规范。不是每帧重置，没有新增动画或定时循环。

作战期间 Ctrl／Meta 滚轮及多指／原生 gesture 只阻止浏览器缩放默认行为，不停止事件传播，不拦截 pointerup／touchend，因此原有双触操作和释放链继续工作。既有 Ctrl +/- 浏览器快捷键防护沿用 INPUT_GUARD155。

Y／自由镜头平移、小地图移镜、菜单列表滚动、模型预览内部相机不受影响。独立回放保留其专属缩放。显式离线诊断页面的 QA／demo／expTest 相机继续可用；认证房间不能因添加 QA 参数而解除作战锁定。新诊断入口 `__VIEW_LOCK205.inspect()` 只读，没有设置缩放的方法。

`tools/test-release205-view-source.cjs` 核对真实候选／反向与边界分支。`tools/test-release205-view-browser.cjs` 从无查询参数的正常菜单进入训练，核对电脑与模拟手机三主题、V、滚轮、Ctrl 缩放键、触摸、free/locked 平移、resize、重进训练。模拟设备和 Headless Edge 不构成安卓真机或原生宿主验收，图片仍需独立审看。
