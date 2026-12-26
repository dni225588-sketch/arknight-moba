from pathlib import Path
from html import escape
import sys
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[3]
RELEASE200 = '--release200' in sys.argv
OUT = ROOT / 'reports' / ('handoff200' if RELEASE200 else 'handoff203')
FOOTER_LABEL = '2.0.0 开发交接　2026年11月11日' if RELEASE200 else '开发审核阶段　2026年11月10日'
OUT.mkdir(parents=True, exist_ok=True)
d = Document()
sec = d.sections[0]
sec.page_width, sec.page_height = Inches(8.5), Inches(11)
sec.top_margin = sec.bottom_margin = Inches(.72)
sec.left_margin = sec.right_margin = Inches(.78)
sec.header_distance = sec.footer_distance = Inches(.3)
for name in ['Normal', 'Title', 'Subtitle', 'Heading 1', 'Heading 2']:
    style = d.styles[name]
    style.font.name = 'Microsoft YaHei'
    style.font.color.rgb = RGBColor(0, 0, 0)
    style.element.rPr.rFonts.set(qn('w:eastAsia'), 'Microsoft YaHei')
d.styles['Normal'].font.size = Pt(11)
d.styles['Normal'].paragraph_format.line_spacing = 1.2
d.styles['Normal'].paragraph_format.space_after = Pt(7)
d.styles['Title'].font.size = Pt(25)
d.styles['Heading 1'].font.size = Pt(17)
d.styles['Heading 1'].paragraph_format.space_after = Pt(12)
d.styles['Heading 2'].font.size = Pt(12)
d.styles['Heading 2'].paragraph_format.space_before = Pt(12)
footer = sec.footer.paragraphs[0]
footer.alignment = 2
footer.add_run(FOOTER_LABEL + '   第 ')
field = OxmlElement('w:fldSimple'); field.set(qn('w:instr'), 'PAGE'); footer._p.append(field)
footer.add_run(' 页')
for r in footer.runs: r.font.size = Pt(8)

def edition_text(text):
    if not RELEASE200: return text
    replacements = {
        '地图精修与塔露拉接入审核阶段': '2.0.0 发行版 · 开发与交接',
        '本文面向项目维护者与协作者，说明当前源码、素材、构建、验证和发布流程。它记录审核阶段的交接状态；正式游戏、线上服务器和旧地图仍需分别核对，不能用预览目录直接覆盖。': '本文面向项目维护者与协作者，说明 2.0.0 的源码、素材、构建、验证和发布流程。发行输入为仓库 game/，包与云端状态分别记录于 docs/releases/2.0.0.json。历史审核目录保留作对照，不再充当当前发行源。',
        '统一地图候选已完成双方高地和双龙坑的几何修整，并通过已列出的通行与资源检查。塔露拉已接入四技能、原版小人、图标、音效、动作与选定的原始特效数据。此处交付本机审核版；实体手机、跨网体验、主观音画及平衡仍需验收，不能据此认定正式发行已经完成。': '2.0.0 已纳入双方高地和双龙坑修整、塔露拉四技能及原版动作与音效。PC 包已通过完整解包比对；安卓包已签名，并验证与 1.9.9.4 的升级连续性。游戏规则、菜单与本地联机检查通过；安卓真机性能及多人公网体验仍需单独验收。',
        '当前云服未部署本候选': '线上状态见 2.0.0 部署回执',
        '角色元数据与说明；隔离构建才临时启用': '角色维护源；生成器启用，正式配置已可选',
        '后文相对路径均以此目录为起点。原游戏基底位于 D:/CodexBuild/ark-moba-grass199-native-20261109/game。该目录是本机候选来源，不能仅凭日期认定它等于云端版本。': '后文相对路径均以此目录为起点。game/ 是冻结的 2.0.0 发行源；docs/releases/2.0.0-source.json 记录其指纹。grass199-native-20261109/game 是历史增量生成基底，仍有工具引用，需要保留，不能误作最新版本。',
        '先打开审核页面和最新报告，确认当前构建状态。继续验证未完成的项，再生成正式候选；不要从文件名中的“final”或“passed”推断整项任务已经完成。所有测试结论都应对应明确的构建哈希、场景和设备。': '先打开 docs/releases/2.0.0.json、2.0.0-source.json 与 reports/release200/。分别核对源码、PC、安卓与云端证据，再处理后续任务。报告应对应明确的构建哈希、场景与设备，不用单个 passed 字段推断全部验收完成。',
        '当前审核目录是独立候选，仓库 game/ 与云端仍是另外两套对象。接手时先记录三者的提交、运行时、核心和配置哈希，再决定下一步，不要把审核结论自动套到另外两套。': '当前 game/ 为 2.0.0 正式发行输入，PC、安卓与部署使用同一冻结目录。独立审核目录保留历史证据。接手时核对发行清单、平台包与真实云端哈希，不从目录名或旧报告推断其版本。',
        '这些默认命令检查仓库 game/，不会自动检查本轮独立审核目录。npm run build 生成便携目录，node tools/ci-smoke.cjs 检查其启动；新增候选仍需本指南列出的独立整合测试。': '这些默认命令检查当前 game/。回归入口按 2.0.0 分片，保留历史 1.9.x 验证器但不把其旧版字节逆变换套在新版上。npm run build 生成便携源码；原生包使用下述平台脚本，不需重复复制整个工程。',
        '审核通过后选定一套完整 game，冻结内容并生成版本清单；PC、Android 与服务端均使用它。仅修改 package.json 版本号不会更新游戏，默认打包脚本也不会自动读取本轮独立审核目录。': '2.0.0 由已审核的完整输入提升到 game/，同时更新游戏、启动器、安卓版本及能力指纹。3528 项资源按清单选入，删除了过期加载入口；地图与核心保持审核字节。后续更新同样先冻结唯一输入，再从中构建三端。',
        '完整工具链与参数分别见 native/pc/README.md 和 native/android/README.md。PC 需要 Windows PowerShell 5.1、Node.js 22 与系统 C# 编译器；Android 需要 JDK 17、SDK 35 和现有签名。显式传入已选游戏目录，输出使用唯一新目录。本轮 Android 能力桥 Java 60 项、JS 15 项通过，未打 APK 或真机验收。': '完整参数见 native/pc/README.md 与 native/android/README.md。PC 用 PowerShell 5.1、Node.js 22、C#；安卓用 JDK 17、SDK 35、现有签名及实际 Python 路径。2.0.0 双端已打包，安卓 code 2000000，60 Java 与 15 JS 检查通过；未宣称安卓真机验收。',
        '仅保留当前开发目录、唯一审核目录、必要回滚及原始素材。历史生成物清理前先列绝对路径、大小与引用，确认没有正在运行或唯一未提交源码，再按指定目录清理，避免再次积累几十份全量构建。': '保留开发源、原始素材、Git 和有效回退。清理清单已核对引用、硬链接与活动进程，但本轮自动审批拒绝删除，因此提供 cleanup-old200.ps1 供本机人工执行。不能把预计可释放空间写成已经释放；执行后记录实际磁盘变化。',
    }
    return replacements.get(text, text)

def p(text, style=None):
    return d.add_paragraph(edition_text(text), style)
def h(text):
    d.add_heading(text, 1)
def sub(text):
    d.add_heading(text, 2)
def code(text):
    para = p(text)
    para.paragraph_format.space_after = Pt(8)
    for r in para.runs:
        r.font.name = 'Consolas'; r.font.size = Pt(9)
    return para
def table(headers, rows, widths):
    t=d.add_table(rows=1, cols=len(headers)); t.autofit=False
    for i, width in enumerate(widths): t.columns[i].width=Inches(width)
    for c, text in zip(t.rows[0].cells, headers):
        c.text=edition_text(text)
        tcpr=c._tc.get_or_add_tcPr(); shade=OxmlElement('w:shd');shade.set(qn('w:fill'),'243E48');tcpr.append(shade)
        for r in c.paragraphs[0].runs:r.font.bold=True;r.font.color.rgb=RGBColor(255,255,255)
    repeat=OxmlElement('w:tblHeader');t.rows[0]._tr.get_or_add_trPr().append(repeat)
    for n, row in enumerate(rows):
        cells=t.add_row().cells
        for c, text in zip(cells,row):
            c.text=edition_text(text)
            if n%2==0:
                sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'F1F4F5');c._tc.get_or_add_tcPr().append(sh)
    for row in t.rows:
        for i,c in enumerate(row.cells):
            c.width=Inches(widths[i]);c.vertical_alignment=1
            tcpr=c._tc.get_or_add_tcPr();b=OxmlElement('w:tcBorders')
            for edge in ['top','left','bottom','right']:
                e=OxmlElement('w:'+edge);e.set(qn('w:val'),'single');e.set(qn('w:sz'),'4');e.set(qn('w:color'),'D9D9D9');b.append(e)
            tcpr.append(b)
            margins=OxmlElement('w:tcMar')
            for edge in ['top','left','bottom','right']:
                e=OxmlElement('w:'+edge);e.set(qn('w:w'),'95');e.set(qn('w:type'),'dxa');margins.append(e)
            tcpr.append(margins)
            for para in c.paragraphs:
                para.paragraph_format.space_after=Pt(3);para.paragraph_format.line_spacing=1.12
                for r in para.runs:r.font.size=Pt(9.5)
    p('')
    return t
def page():d.add_page_break()

p('灰烬交汇开发与交接指导','Title')
p('地图精修与塔露拉接入审核阶段','Subtitle')
p('本文面向项目维护者与协作者，说明当前源码、素材、构建、验证和发布流程。它记录审核阶段的交接状态；正式游戏、线上服务器和旧地图仍需分别核对，不能用预览目录直接覆盖。')
sub('当前结论')
p('统一地图候选已完成双方高地和双龙坑的几何修整，并通过已列出的通行与资源检查。塔露拉已接入四技能、原版小人、图标、音效、动作与选定的原始特效数据。此处交付本机审核版；实体手机、跨网体验、主观音画及平衡仍需验收，不能据此认定正式发行已经完成。')
table(['项目','已完成的证据','交付边界'],[
('地图候选','七组同机位对比；路线、兵线和场景重建检查','新碰撞有局部变化；实体机仍需检查'),
('塔露拉逻辑','服务端与内嵌核心；Q W E R 与视野校验','数值仍需实际对局平衡'),
('输入与动作','PC 原生动作；手机四键及双指测试','模拟视口不能替代实体设备'),
('联机整合','小型覆盖层；HTTP SSE 观战和版本拒绝测试','当前云服未部署本候选'),
], [1.05,3.25,2.6])
sub('工作目录与原版保留')
code('D:/CodexBuild/ark-moba-sync197')
p('后文相对路径均以此目录为起点。原游戏基底位于 D:/CodexBuild/ark-moba-grass199-native-20261109/game。该目录是本机候选来源，不能仅凭日期认定它等于云端版本。')
p('旧地图由原版文件和原版入口保留。新候选的画面与碰撞必须整套使用，不能在新碰撞房间里只切回旧外观。')

page();h('目录与文件职责')
table(['目录或文件','用途'],[
('heroes/talulah202.cjs','角色元数据与说明；隔离构建才临时启用'),
('art-source/talulah202/core.js 和 spec.json','权威技能行为、数值和成长；不能只改客户端'),
('art-source/talulah202/patch-core.cjs','同时补入服务端与浏览器内嵌战斗核心'),
('art-source/talulah202/runtime-preview','隔离构建、输入 HUD 音效和原生动作适配'),
('art-source/talulah202/fx','事件路由、原生材质桥接与几何适配'),
('art-source/talulah202/native-source','原始粒子 网格 材质证明与紧凑运行数据'),
('art-source/sanctuary203','固定地图变更及可复用运行时补丁'),
('art-source/talulah202/integration','联机覆盖层、版本指纹及自包含审核目录生成'),
('reports/sanctuary 和 reports/talulah202','带构建哈希的测试、画面和局限记录'),
], [3.25,3.65])
sub('接手前先核对')
p('读取 runtime-preview/build/receipt.json，确认它指向的 runtime 文件、内容哈希与实际加载的 URL 一致。测试过程中不要改写同一构建目录，否则报告可能误记另一个版本。使用独占端口，并只停止自己创建的进程。')
p('核对 Git 分支、远端与打开的 PR。已核对的工作分支为 codex/release199-cloud-ui；此前 PR 11 尚未合并，CI 曾出现内存耗尽与超时。应读取当前 CI 结果，不能沿用旧报告认定已经解决。')
sub('资料入口')
code('art-source/talulah202/runtime-preview/INTEGRATION-HANDOFF-20261110.md\nart-source/talulah202/integration/PREPARATION-RESULT-20261110.md\nreports/sanctuary/architecture203-review-index.json')

page();h('构建与本机审核')
p('以下命令在工作目录运行。首先固定源码和原生数据，再统一构建；不要把中间生成物当成发行包。')
sub('一 生成原生运行数据')
code('node art-source/talulah202/native-source/compile-runtime.cjs')
p('此步骤从保留的原始导出中筛选实际使用的特效，输出 runtime-copy-list.json。运行数据按需读取，完整原始对象与汇编留在源码资料目录。')
sub('二 统一构建并核对资源')
code('node art-source/talulah202/runtime-preview/build.cjs\nnode art-source/talulah202/runtime-preview/audit-resource-inventory.cjs')
p('构建同时接入地图、小人比例、技能行为、输入、原生动作和音效。审计检查每项资源的来源、字节数、哈希与清单记录。缺文件或哈希不一致时应停止，不可手改哈希掩盖差异。')
sub('三 启动隔离预览')
code('cd art-source/talulah202/runtime-preview/build\nnode lan-server.cjs --port 18996')
p('浏览器打开 http://127.0.0.1:18996。此预览有测试控制与共享素材回退，仅用于开发。查看地图对比可打开 art-source/talulah202/review/index.html。')
sub('四 生成联机整合覆盖层')
code('node art-source/talulah202/integration/prepare-overlay.cjs\n  --out=<integration/staging 下的全新目录>')
p('两行表示同一条命令。脚本保留联机优化，移除预览控制，补回两端 Texas Q 修复，按战斗核心与配置生成能力指纹。输出是小型覆盖层，尚不包含全部原有资源。')
sub('五 只生成一份自包含审核目录')
code('node art-source/talulah202/integration/materialize-review.cjs\n  --overlay=<已验证覆盖层> --out=<全新审核目录> [--execute]')
p('首次复制默认仅列计划，加 --execute 后生成唯一目录。已有目录按 integration/UPDATE-REVIEW.md 增量更新并逐文件校验，不再复制全量。')

page();h('地图约束与验证')
p('地图入口为 art-source/sanctuary203/index.cjs。createMap(originalMap) 校验原地图并产生候选；patchRuntime(source) 校验补丁上下文。两者使用同一份冻结数据，不依赖环境变量或临时试验脚本。')
code('原地图 SHA256\n466942af404d07d886cab3b855f4d45b54cdf3896c5d88cefca75c16f61f12d4\n候选 SHA256\ne8711b1eb54c34f932edc5b61b859e4a5651ff4cd367953e4c2672654a0e55dd')
p('候选同步修整柱栏台基、龙坑及相关轮廓，并用连续原生铺装处理高地与道路接缝。碰撞面积和局部贴墙可行走范围确实发生变化；道路仍按 12 世界单位处理。不能将它描述为碰撞完全不变。')
table(['检查','已记录结果','适用范围'],[
('地图同步','服务端配置 Match 与 PC 手机视口哈希一致','本机统一构建'),
('通行与位移','122 路线 132 墙边移动 66 次阿斯卡纶 E 通过','指定路径与采样位置'),
('兵线','双内核双方四波 共 192 单位抵达并攻击水晶','隔离模拟'),
('封口','四处既有封口维持阻挡','边界与导航采样'),
('资源重建','连续四次计数稳定 私有几何正常释放','场景重建 非实体机压力'),
], [1.2,3.45,2.25])
p('同机位整图绘制调用减少 2，geometry 112 降至 110，texture 38 降至 36；这些是资源与绘制数量，不是玩家设备帧率结论。')
p('验收时还要走查三条路、三个高地入口、塔与泉水周围、双龙坑全部可见边缘，检查遮挡、闪面、错缝和草丛显示。实体手机和完整对局仍需覆盖。')

page();h('塔露拉技能与视觉接入')
table(['部分','设计与素材'],[
('普通攻击','干员原版小人 Attack 与原版普攻素材和声音'),
('Q','两次强化攻击 使用干员原版 S1 与 Skill_1 动作'),
('W 护盾','干员 S2 基础表现 加主题淡橙球壳'),
('W 二段','黑蛇普通斩击的原网格 粒子与动画 以及原音效'),
('E','友军需抵达其身边给盾；敌方路径伤害附灼烧'),
('R','5秒引导，前方44×48，7列隔列留空；单颗爆炸半径2.05，单波60/90/120+25%法强'),
], [1.25,5.65])
p('电脑 WASD 方案的四技能为 Q 空格 V R；LOL 方案为 Q W E R。手机使用右侧弧形四键，E 自动成长，不单独消耗技能点。升级按钮、冷却与状态均应读取权威快照。')
sub('原生数据与适配边界')
p('原始干员数据包括 17 个 prefab、191 粒子层、原始网格与普通 MeshRenderer。Shader 等价证明保存在 native-source/shader-equivalence.json，实际运行只打包选用的数据与贴图。新旧程序不等价时必须实现或明确标记待支持，不能冒用旧哈希。')
p('Ram AlphaBlend Additive Disturb 有等价证明；S3 VertexDisturb 独立翻译。保留原网格 UV TRS 与双面设置。R 合批三层原版飞行网格，省略九层额外拖尾粒子。手机依源路径禁用七层，尚未复刻两项额外密度比例，预算按未缩密度计。此版本不宣称 Unity 全粒子逐帧复现。')
sub('事件和回收')
p('强化攻击用攻击编号去重；取消前摇不应发出挥击，命中声与命中效果分开处理。所有显示只能读取已过滤快照。退出时检查新增粒子系统、前景集合、实例网格、私有贴图和音源是否回收；共享贴图不得误释放。')
p('设备试听应同时播放背景音乐与技能，检查普通挥击、强化斩、盾、二段命中及火雨的音量和叠音。静音浏览器测试只能证明调度与解码。')

page();h('联机整合与发布流程')
p('覆盖层保留现有背压、房间信息省略、网络时钟和观战逻辑，两端使用相同核心与地图。能力标识包含核心与配置指纹；新旧不匹配时在加入或恢复前显示升级提示，旧客户端由服务端拒绝。成功绑定席位后移动与技能不重复等待能力查询，避免为操作额外增加网络往返。')
p('新候选不应直接热覆盖有旧版对局的服务器。部署前核对真实云端文件哈希与运行进程，安排旧对局结束或保留旧进程端口；然后切换入口并保留回滚文件。当前准备脚本不会执行云部署。')
sub('发布前必须完成的实际检查')
for text in [
'在最终自包含目录验证资源完整性和哈希，确认没有本机绝对路径回退、测试 sandbox 或强制本地模式。',
'真实操作普通攻击与 Q W E R，检查敌方与友方 E、取消施法、死亡、视野、重连、观战和技能音效。',
'在实体 Android 与 PC 上反复进入退出和切图，检查内存、显存、帧时间与输入；软件渲染截图不能代替这些结果。',
'进行跨网双人及多人对局，记录 RTT 抖动、操作延迟、快照大小、服务器 tick 与背压，检查旧版拒绝是否清楚。',
'审阅 Git 差异和 CI，排除临时截图、重复全量资源与凭据；依据最终范围重写 PR 标题与说明。',
'通过音画审核后再制作正式包，记录版本号、提交、地图与核心哈希、资源清单、包哈希和启动方法。',
]:p(text,'List Number')
sub('接手后的第一件事')
p('先打开审核页面和最新报告，确认当前构建状态。继续验证未完成的项，再生成正式候选；不要从文件名中的“final”或“passed”推断整项任务已经完成。所有测试结论都应对应明确的构建哈希、场景和设备。')

page();h('全项目协作与任务接力')
p('当前审核目录是独立候选，仓库 game/ 与云端仍是另外两套对象。接手时先记录三者的提交、运行时、核心和配置哈希，再决定下一步，不要把审核结论自动套到另外两套。')
sub('常规开发闭环')
for text in [
'从当前已验证基线建立功能分支，拉取并审阅协作者 PR；保留双方维护模块，只适配必要差异，避免用旧版整份 runtime 覆盖新功能。',
'先改 heroes/ 或 art-source/ 维护源，用匹配基线的工具同步两端核心、配置、运行时引用和 UTF-8 字节清单。',
'先做改变所需的专项规则和实际画面检查，再在待合并 game/ 上执行常规检查与回归。失败须定位，不得靠删除测试或只更新清单通过。',
'提交源码与来源记录，通过 PR 说明触发条件、最终行为和验证范围。报告、录屏、全量重复包、node_modules 和签名材料不入库。',
]:p(text,'List Number')
code('npm run check\nnpm test\nnpm run test:regression')
p('这些默认命令检查仓库 game/，不会自动检查本轮独立审核目录。npm run build 生成便携目录，node tools/ci-smoke.cjs 检查其启动；新增候选仍需本指南列出的独立整合测试。')
sub('历史任务维护入口')
table(['任务','维护源与接手原则'],[
('全干员特效与音效','vfx194、rework-audio195 及各干员模块；原版、皮肤和补充特效不能整套互相覆盖。'),
('EW 与逻各斯重做','ew195 和 logos195 的规则、fx、ui 模块；同时检查核心、状态条与音效。'),
('锏／大特／薇薇安娜','jian193/194、theresis191/192/193、viviana196；数值以当前配置与专项记录为准。'),
('输入 HUD 与经济','controls194、playerhud194、ammo-hud1951、bounty1953；保留蓝条下弹药和主动装备栏。'),
('AI 与运行优化','ai-retreat198、optimization197、network199；分别测视野、移动时钟与网络帧，不混为一个性能结论。'),
], [1.65,5.25])
p('本页为接力索引，历史功能未在本轮全面重验。接手时逐项记录角色、技能阶段、素材版本与问题状态。')

page();h('部署、平台打包与回滚')
sub('先确定唯一发行输入')
p('审核通过后选定一套完整 game，冻结内容并生成版本清单；PC、Android 与服务端均使用它。仅修改 package.json 版本号不会更新游戏，默认打包脚本也不会自动读取本轮独立审核目录。')
sub('PC 与 Android')
p('完整工具链与参数分别见 native/pc/README.md 和 native/android/README.md。PC 需要 Windows PowerShell 5.1、Node.js 22 与系统 C# 编译器；Android 需要 JDK 17、SDK 35 和现有签名。显式传入已选游戏目录，输出使用唯一新目录。本轮 Android 能力桥 Java 60 项、JS 15 项通过，未打 APK 或真机验收。')
code('PC：native/pc/build.ps1 的 -GameRoot 与 -OutputRoot\nAndroid：native/android/build.ps1 的 -GameDir 与 -OutputRoot')
p('先执行平台预检，再生成包。Android 未签名包不能安装；正式更新必须沿用原签名。签名路径和密码由本机安全配置提供，不写入命令记录、聊天、仓库或交接文档。检查最终包内资源与发行清单一致，并实际安装启动。')
sub('云服务与观战')
p('使用 deploy/network199/README.md 的新版流程，不能重用旧 cloud199 安装器。已记录的临时保护值是 2 房间、每房 1 观众与 10 秒独立观战延迟；实际值须读取当前服务配置和 readiness，不能据此认定公网容量已经验收。')
p('部署前核对服务器真实 current 指向、运行进程、文件哈希和活跃房间。事务式脚本会重启服务并终止内存中的对局，需等待旧房间结束或保留旧进程。上传唯一新 release，校验后切入口，再检查健康接口与真实双人操作。')
code('/opt/ark-moba/current\n/opt/ark-moba/previous\n/opt/ark-moba/deploy/deploy.sh rollback')
p('rollback 会切回 previous 并重启，配置与 readiness 不会因此自动回到旧值，必须重新核对。保留 /var/lib/ark-moba 的共享数据；不要删除原始素材、签名或唯一可用回滚版本。')
sub('发行记录与空间管理')
p('发行记录应包括源码提交、版本、核心 配置 runtime 资源清单与安装包哈希、平台、实际测试设备和仍有的限制。同步 GitHub 时分别说明已合并源码、已发包、已部署三种状态。')
p('仅保留当前开发目录、唯一审核目录、必要回滚及原始素材。历史生成物清理前先列绝对路径、大小与引用，确认没有正在运行或唯一未提交源码，再按指定目录清理，避免再次积累几十份全量构建。')

target=OUT/'灰烬交汇开发与交接指导.docx'
d.save(target)
print(target)

# A browser-readable handoff is also provided. The local bundled DOCX renderer
# currently has no LibreOffice binary, so the DOCX remains an internal draft.
def text_with_breaks(element):
    return ''.join((node.text or '') if node.tag==qn('w:t') else '\n' if node.tag==qn('w:br') else '' for node in element.iter())

parts=['<section class="page">']; page_number=1
for element in d.element.body:
    if element.tag==qn('w:p'):
        if element.xpath('.//w:br[@w:type="page"]'):
            parts.append(f'<footer>{FOOTER_LABEL}　第 {page_number} 页</footer></section><section class="page">');page_number+=1
            continue
        text=text_with_breaks(element)
        if not text: continue
        style=element.xpath('./w:pPr/w:pStyle/@w:val')
        is_code=bool(element.xpath('.//w:rFonts[@w:ascii="Consolas"]'))
        tag='h1' if style==['Title'] else 'h2' if style==['Heading1'] else 'h3' if style==['Heading2'] else 'pre' if is_code else 'p'
        cls=' class="step"' if style==['ListNumber'] else ''
        parts.append(f'<{tag}{cls}>{escape(text).replace(chr(10),"<br>")}</{tag}>')
    elif element.tag==qn('w:tbl'):
        parts.append('<table>')
        for row_index,row in enumerate(element.xpath('./w:tr')):
            tag='th' if row_index==0 else 'td'
            parts.append('<tr>'+''.join(f'<{tag}>'+escape(''.join(c.xpath('.//w:t/text()')))+f'</{tag}>' for c in row.xpath('./w:tc'))+'</tr>')
        parts.append('</table>')
parts.append(f'<footer>{FOOTER_LABEL}　第 {page_number} 页</footer></section>')
html='''<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>灰烬交汇开发与交接指导</title><style>
*{box-sizing:border-box}body{margin:0;background:#dfe5e7;color:#111;font:15px/1.65 "Microsoft YaHei",system-ui,sans-serif}.page{position:relative;max-width:816px;min-height:1056px;margin:24px auto;padding:60px 65px 65px;background:white;box-shadow:0 3px 18px #10232b22}h1{font-size:30px;font-weight:700;margin:0 0 24px}h2{font-size:23px;margin:0 0 22px}h3{font-size:17px;margin:20px 0 8px}p{margin:0 0 11px;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;margin:12px 0 18px;font-size:13px;line-height:1.5}td,th{border:1px solid #d9d9d9;padding:10px 11px;text-align:left;vertical-align:middle;overflow-wrap:anywhere}th{background:#243e48;color:white}tr:nth-child(even) td{background:#f1f4f5}footer{margin-top:24px;color:#555;font-size:11px;text-align:right}@media(max-width:650px){.page{margin:0 0 16px;padding:24px 20px;min-height:0}h1{font-size:25px}td,th{padding:8px;font-size:12px}}@media print{@page{size:Letter;margin:0}body{background:white}.page{max-width:none;width:8.5in;margin:0;box-shadow:none;break-after:page;min-height:11in;padding:.72in .78in}.page:last-child{break-after:auto}.page:nth-of-type(7){padding-top:.6in;padding-bottom:.6in}.page:nth-of-type(8){padding-top:.64in;padding-bottom:.64in}}
</style><style>pre{font:12px/1.55 Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 14px}.page{counter-reset:step}.page:nth-of-type(n+7){font-size:14px;line-height:1.55}.page:nth-of-type(n+7) td,.page:nth-of-type(n+7) th{padding:8px 11px}.page:nth-of-type(n+7) h3{margin-top:16px}.step{position:relative;padding-left:24px}.step:before{counter-increment:step;content:counter(step) ".";position:absolute;left:0}</style>'''+''.join(parts)+'</html>'
(OUT/'灰烬交汇开发与交接指导.html').write_text(html,encoding='utf-8')
