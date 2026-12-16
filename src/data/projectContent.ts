// Project write-ups for the home page (ProjectShowcase.astro) and the CV page. Classification lives in projects.ts.
import { toolUrl, type Language } from './siteTools.ts';

export type ProjectPhoto = {
  src: string; width: number; height: number; alt: string; caption: string; focus?: 'award' | 'team' | 'top' | 'upper';
};

export type Project = {
  id: string; title: string; context: string; date: string; award?: string; role?: string; blurb: string; part?: string;
  steps: [string, string][]; facts: string[]; stack: string[]; links: { href: string; label: string }[];
  photos?: ProjectPhoto[];
  game: { title: string; goal: string }; caption: string; labels: string[];
};

export function projectContent(lang: Language): Project[] {
  const zh = lang === 'zh';
  const t = (en: string, cn: string) => (zh ? cn : en);
  const mona = toolUrl('pid', lang) + '?scenario=mona&payload=0.5&compare=1&kp=8&ki=1&kd=4';
  return [
  {
    id: 'huawei-arena-2026', title: t('Stress or Sweat? Wrist PPG classification', '是压力，还是运动？腕部 PPG 状态分类'),
    context: t('Huawei Finland Tech Arena 2026, Helsinki (Team New Bee)', 'Huawei Finland Tech Arena 2026，赫尔辛基（Team New Bee）'), date: t('Dec. 2026', '2026.12'),
    award: t('First Prize (1st of 205 teams)', '一等奖（205 支队伍第 1 名）'),
    blurb: t("Classifies rest, mental stress and exercise from wristband optical pulse (PPG), skin conductance and skin temperature without an accelerometer. Built with Yizhen Bi as Team New Bee and deployed end to end on an STM32F407 microcontroller within 30 s look-ahead and 1 MiB flash limits (1.33% CPU load, 83/100 leaderboard score), winning First Prize (1st of 205 teams, €6,000) in Helsinki.", "在无加速度计条件下，基于手环光学脉搏波（PPG）、皮肤电导与皮肤温度区分静息、心理压力与运动。与 Yizhen Bi 组成 Team New Bee 完成全流程开发，完整管线部署于 STM32F407 微控制器，满足 ≤30 s 前瞻与 ≤1 MiB 闪存约束（片上 CPU 负载 1.33%，公开榜得分 83/100），获赫尔辛基现场决赛一等奖（205 支队伍第 1 名，奖金 €6,000）。"),
    steps: [
      [t("Sensing & baseline", "传感与基线"), t("Extracts causal physiological features from 64 Hz optical pulse morphology, skin conductance responses, skin temperature and optical motion rhythm, normalised online against a wearer-specific baseline without pre-calibration.", "从 64 Hz 光学脉搏波形、皮肤电反应、皮肤温度及光学运动节律提取因果生理特征，并在佩戴过程中在线学习个人基线，无需预先校准。")],
      [t("Two-view inference", "双视图推理"), t("Fuses a context view (decision trees and a small MLP) with 4-bit temporal convolutional networks trained on spliced mixed-protocol streams, using at most 30 s of future signal per decision.", "融合上下文视图（决策树与轻量 MLP）和在拼接混合范式数据流上训练的 4 位时间卷积网络，每次判定最多使用 30 s 未来信号。")],
      [t("STM32 deployment", "STM32 端侧部署"), t("Runs the complete streaming pipeline bare-metal on an STM32F407 within 1 MiB flash at 1.33% CPU load, producing labels identical to the Python reference implementation.", "完整流式管线以裸机方式运行在 STM32F407 上，闪存占用低于 1 MiB、片上 CPU 负载 1.33%，输出标签与 Python 参考实现逐点一致。")],
    ],
    facts: [
      t("Scored 83/100 on the public leaderboard under the ≤30 s look-ahead and ≤1 MiB flash constraints, winning First Prize (1st of 205 teams, €6,000) at the Helsinki on-site final.", "在 ≤30 s 前瞻与 ≤1 MiB 闪存约束下取得公开榜 83/100 得分，并在赫尔辛基现场决赛获一等奖（205 支队伍第 1 名，奖金 €6,000）。"),
      t("A tunable decision offset trades sensitivity against false stress alarms during rest without retraining.", "无需重新训练，调整决策偏置即可在灵敏度与静息时段压力误报率之间权衡。"),
    ],
    stack: ['STM32F407', 'C', 'Python', 'PPG', '4-bit TCN', 'TinyML'],
    links: [
      { href: 'https://huawei.agorize.com/en/challenges/2026-finland-tech-arena', label: t('Official challenge page', '官方赛事页面') },
    ],
    photos: [
      {
        src: '/images/huawei-arena-2026-award.webp',
        width: 1440,
        height: 811,
        alt: t('Team New Bee receiving the First Prize (€6,000) cheque from the Huawei Finland Tech Arena 2026 jury in Helsinki', 'Team New Bee 在赫尔辛基 Huawei Finland Tech Arena 2026 现场领取一等奖（€6,000）支票板'),
        caption: t('Award ceremony in Helsinki: First Prize (1st of 205 teams, €6,000) with the Huawei Finland jury.', '赫尔辛基颁奖现场：Team New Bee 与 Huawei Finland 评审团合影（一等奖，205 支队伍第 1 名，€6,000）。'),
        focus: 'award',
      },
      {
        src: '/images/huawei-arena-2026-team.webp',
        width: 1440,
        height: 1080,
        alt: t('Yizhen Bi and Donglin Li standing in front of the "Telling Stress from Sweat" final pitch slide in Helsinki', 'Yizhen Bi 与李栋林在赫尔辛基决赛现场 “Telling Stress from Sweat” 路演大屏前合影'),
        caption: t('Team New Bee (Yizhen Bi and Donglin Li) before the final pitch in Helsinki.', 'Team New Bee（Yizhen Bi 与李栋林）在赫尔辛基决赛路演大屏前合影。'),
        focus: 'team',
      },
      {
        src: '/images/huawei-arena-2026-stm32.webp',
        width: 1440,
        height: 1079,
        alt: t('STM32F407 development board connected via ST-Link V2 programmer for on-chip deployment verification', '通过 ST-Link V2 烧录器连接的 STM32F407 开发板，用于片上部署验证'),
        caption: t('STM32F407 target board connected via ST-Link V2 for bare-metal on-chip verification (1.33% CPU load, ≤1 MiB flash).', '通过 ST-Link V2 连接的 STM32F407 裸机部署验证开发板（片上 CPU 负载 1.33%，闪存 ≤1 MiB）。'),
      },
    ],
    game: { title: t('Stress or sweat?', '压力还是运动？'), goal: t('Read pulse width, skin conductance and motion rhythm to label each segment as Rest, Stress or Activity.', '结合脉搏宽度、皮肤电导与运动节律，判别每段信号属于静息、压力还是运动。') },
    caption: t('Wrist sensors, ≤30 s causal pipeline and STM32F407 bare-metal runtime', '腕部传感、≤30 秒因果管线与 STM32F407 裸机运行'),
    labels: [t('PPG · EDA · Temp', 'PPG · EDA · 皮温'), t('≤30 s pipeline', '≤30 s 管线'), 'STM32F407 · 1.33%'],
  },
  {
    id: 'hackabot-2026', title: t('Robots pushing a trolley together', '多机器人协同推车'),
    context: t('Hack-a-Bot 2026, UoM RoboSoc', 'Hack-a-Bot 2026，曼彻斯特大学 RoboSoc'), date: t('Mar. 2026', '2026.03'),
    award: t('Third prize', '三等奖'), role: t('Team leader', '团队负责人'),
    blurb: t("Up to three MONA differential-drive robots must push a trolley into a goal zone around obstacles, sensing only through a shared overhead camera and communicating over Wi-Fi. Perception, planning and formation control run centrally on a laptop as one closed loop.", "最多三台 MONA 差速机器人须绕开障碍、把推车推入目标区；感知只有一台共享的头顶相机，通信只有 Wi-Fi。感知、规划与编队控制集中运行在笔记本上，形成集中式控制回路。"),
    part: t('led the team and the whole software stack: ArUco localisation, clearance-aware A* planning, Pure Pursuit and PID tracking, and the robot link', '带队，并负责整套软件：ArUco 定位、留足安全距离的 A* 规划、Pure Pursuit 与 PID 跟踪，以及和机器人的通信'),
    steps: [
      [t("Perception", "感知"), t("ArUco pose estimation places every robot, the trolley and the goal in one arena frame, and a short-horizon tracker bridges brief marker dropouts. Obstacles are colour-segmented into an occupancy grid with the markers themselves masked out.", "ArUco 位姿估计把机器人、推车和目标区统一到场地坐标系，短时跟踪器补上标记的短暂丢失；障碍物经颜色分割写入占用栅格，并剔除标记自身所在区域。")],
      [t("Planning", "规划"), t("A* searches the grid with obstacles inflated by the robot footprint and a penalty on turning; the path is then simplified (Ramer–Douglas–Peucker) and smoothed (Chaikin). The trolley leg carries a heavier turn penalty because a pushing formation turns poorly.", "A* 在按机器人尺寸膨胀后的栅格上搜索，并对转向加罚；路径再经 Ramer–Douglas–Peucker 化简和 Chaikin 平滑。推车段的转向罚项更重，因为推车队形难以转弯。")],
      [t("Formation control", "编队控制"), t("Pure Pursuit with adaptive look-ahead brings each robot to its slot behind the trolley. During the push, a rigid-body controller holds every robot at a fixed offset from the trolley pose, correcting position and heading error with encoder-based yaw damping.", "Pure Pursuit（自适应前视距离）把各机器人送到推车后方的编队位置；合推阶段，刚体编队控制器让每台机器人相对推车位姿保持固定偏置，校正位置与航向误差，并以编码器做偏航阻尼。")],
    ],
    facts: [
      t("Fail-safe layers for a Wi-Fi control loop: a command watchdog on each robot, a stop on stale vision, and stall detection from the encoders.", "Wi-Fi 控制回路的安全保护：机器人端指令看门狗、视觉数据过期即停、编码器堵转检测。"),
      t("A mission state machine sequences binding (robot to marker), planning, approach and push, with an explicit fault state.", "任务状态机依次执行绑定（机器人与标记配对）、规划、接近、合推，并设有显式故障态。"),
    ],
    stack: ['OpenCV', 'ArUco', 'A*', 'Pure Pursuit', 'PID', 'TCP'],
    links: [{ href: 'https://hackabot-2026.com/live/project-4/', label: t('Official brief', '官方赛题') }],
    photos: [
      {
        src: '/images/hackabot-2026-mission.webp',
        width: 1440,
        height: 810,
        alt: t('Overhead camera frame of MONA robots pushing a trolley with ArUco pose markers, inflated obstacles and A* path overlay', '多台 MONA 机器人协同推车的头顶相机画面，叠加 ArUco 位姿标记、障碍膨胀边界与 A* 规划路径'),
        caption: t('Live overhead arena frame during an autonomous multi-robot trolley push run: ArUco pose tracking, obstacle inflation and planned A* path.', '多机器人协同推车实机俯视画面：ArUco 位姿跟踪、障碍膨胀与 A* 规划轨迹。'),
      },
      {
        src: '/images/hackabot-2026-arena.webp',
        width: 1440,
        height: 810,
        alt: t('Overhead arena localisation display showing tracked markers on the trolley, MONA robots, obstacles and goal zone', '场地俯视定位界面，同步标注推车、MONA 机器人、障碍物与目标区位置'),
        caption: t('Overhead arena localisation readiness view locking the trolley, MONA robots, obstacles and goal zone.', '场地俯视定位就绪画面：同步锁定推车、MONA 机器人、障碍区与目标区。'),
      },
    ],
    game: { title: t('Trolley push', '协同推车'), goal: t('Drive both robots and push the trolley into the goal zone.', '同时控制两台机器人，将推车推入终点区。') },
    caption: t('Overhead view of the arena', '场地俯视图'), labels: [t('Goal area', '目标区')],
  },
  {
    id: 'openclaw-2026', title: 'OperatorOne',
    context: t('UK AI Agent Hackathon EP4 × OpenClaw, Imperial College London', 'UK AI Agent Hackathon EP4 × OpenClaw，伦敦帝国理工学院'), date: t('Mar. 2026', '2026.03'),
    blurb: t("A multi-agent system that takes a business idea through product, marketing, sales and operations. A CEO orchestrator runs four specialist OpenClaw agents in stage-gated cycles towards a revenue target.", "一个把商业想法推进到产品、市场、销售与运营的多智能体系统：CEO 编排器以分阶段门控的循环调度四个 OpenClaw 专职智能体，向收入目标迭代。"),
    part: t('the CEO orchestrator, the dashboard’s run API and timeline, the GLM-5 model connection with its preflight check, the safety switches for live actions, and the submission documents', 'CEO 编排脚本，仪表板的运行接口和时间线，GLM-5 模型接入和预检，真实外发动作的安全开关，以及参赛提交材料'),
    steps: [
      [t("Orchestration", "编排"), t("The orchestrator holds the venture state (goal, budget, deadline) and runs Product → Marketing → Sales → Operations until the target is met or the cycle limit is reached. Every external action is gated by an approval file.", "编排器维护项目状态（目标、预算、期限），按产品 → 市场 → 销售 → 运营循环执行，直至达成目标或用尽轮次上限；所有对外动作都经审批文件门控。")],
      [t("Contracts", "契约"), t("Agents exchange typed, versioned JSON contracts instead of chained prompts. A validator checks every hand-off in CI, so a malformed output halts the pipeline rather than propagating downstream.", "智能体之间传递带类型与版本号的 JSON 契约，而非串联提示词；CI 中的校验器检查每一次交接，格式错误的产出会中止流水线，而不是向下游传播。")],
      [t("Feedback", "反馈"), t("Operations writes feedback and iteration contracts back to the upstream agents for the next cycle. The dashboard exposes a run API, a per-run timeline and error visualisation.", "运营智能体把反馈与迭代契约写回上游智能体，进入下一轮；仪表板提供运行接口、单次运行时间线和错误可视化。")],
    ],
    facts: [
      t("A dry-run mode exercises the full loop with simulated replies, making the demo reproducible at zero API cost; live email and deployment require a manual arm plus confirmation.", "演示模式以模拟回复跑通完整循环，零 API 成本即可复现；真实发信与部署须先手动解锁再二次确认。"),
      t("The GLM-5 provider sits behind a hard preflight gate with no silent fallback, and every model call is audited by model, step, latency and token use.", "GLM-5 接入设硬性预检、不做静默回退，每次模型调用按模型、步骤、延迟和用量留痕审计。"),
    ],
    stack: ['OpenClaw', 'Python', 'GLM-5', 'JSON', 'GitHub Actions'],
    links: [{ href: 'https://github.com/Daihaolin201/operator-one', label: t('Code on GitHub', 'GitHub 代码库') }],
    game: { title: t('Venture loop', '智能体经营循环'), goal: t('Keep four agents at capacity and clear stuck stages and complaints before they cost revenue.', '保持四个智能体满负荷运转，及时处理环节卡顿和客户投诉。') },
    caption: t('The CEO agent and the four agents it runs', 'CEO 智能体和它调度的四个智能体'),
    labels: [t('Product', '产品'), t('Marketing', '市场'), t('Sales', '销售'), t('Operations', '运营'), 'CEO', t('Dashboard: run timeline', '仪表板：运行时间线'), t('feedback', '反馈'), t('approval', '审批')],
  },
  {
    id: 'hackabot-2025', title: t('MONA delivery bot', 'MONA 自主配送机器人'),
    context: t('Hack-a-Bot 2025, UoM RoboSoc & Sony', 'Hack-a-Bot 2025，曼彻斯特大学 RoboSoc 与 Sony'), date: t('Mar. 2025', '2025.03'), award: t('First prize', '一等奖'),
    blurb: t("A 24-hour challenge: a MONA robot must deliver autonomously through a tape maze, Start → Pickup → Dropoff, in a single timed run, localised only from an overhead camera stream.", "24 小时挑战：MONA 机器人须在一次限时运行中自主穿越胶带迷宫，完成起点 → 取货点 → 卸货点的配送，定位只依赖头顶摄像头的视频流。"),
    part: t('the overhead vision, A* planning and PID control, and the Arduino code for the radio link and motor calibration', '头顶视觉、A* 规划和 PID 控制，以及无线链路和电机校准的 Arduino 代码'),
    steps: [
      [t("Mapping", "建图"), t("Adaptive Gaussian thresholding and morphological closing extract the tape network under uneven lighting. ArUco markers locate Start, Pickup, Dropoff and the robot, and each waypoint is snapped to the nearest traversable pixel.", "自适应高斯阈值配合形态学闭运算，在光照不均时提取胶带路网；ArUco 标记给出起点、取货点、卸货点与机器人位置，各航点吸附到最近的可通行像素。")],
      [t("Planning", "规划"), t("A 4-connected A* with a Manhattan heuristic plans both legs and joins them into one waypoint sequence.", "四连通 A*（曼哈顿启发）分别规划两段路线，并拼接为一条航点序列。")],
      [t("Control", "控制"), t("A PID loop on distance and heading error produces differential wheel commands, relayed laptop → USB → NRF24L01 → robot. Integral clamping with a reset at every waypoint prevents windup; the robot pauses and reverses at the pickup.", "PID 按距离与航向误差生成差速轮指令，经笔记本 → USB → NRF24L01 无线链路下发；积分限幅并在每个航点清零以防饱和，到取货点停顿后掉头。")],
    ],
    facts: [
      t("An encoder calibration routine measured the left–right motor mismatch to derive wheel compensation.", "以编码器标定程序测量左右电机差异，得出轮速补偿系数。"),
    ],
    stack: ['OpenCV', 'ArUco', 'A*', 'PID', 'NRF24L01', 'Arduino'],
    links: [{ href: 'https://uom-robosoc.github.io/tasks/Task%202.html', label: t('Official brief', '官方赛题') }, { href: mona, label: t('Open the PID challenge', '打开 PID 调参挑战') }],
    photos: [
      {
        src: '/images/hackabot-2025-award.webp',
        width: 1272,
        height: 1440,
        alt: t('Team members holding First Prize awards at Hack-a-Bot 2025 hosted by UoM RoboSoc and Sony', '团队成员在曼彻斯特大学 RoboSoc 与 Sony 主办的 Hack-a-Bot 2025 现场领取一等奖奖品'),
        caption: t('Receiving First Prize at Hack-a-Bot 2025 (UoM RoboSoc & Sony).', 'Hack-a-Bot 2025（曼彻斯特大学 RoboSoc 与 Sony）一等奖颁奖现场。'),
        focus: 'top',
      },
      {
        src: '/images/hackabot-2025-planner.webp',
        width: 1440,
        height: 837,
        alt: t('Laptop screen showing overhead tape-maze extraction, A* path from Start to Pickup and Dropoff, and PID telemetry', '笔记本电脑实时调试界面，显示头顶胶带迷宫提取、起点到取货与卸货点的 A* 路径及 PID 遥测'),
        caption: t('Live laptop view during the 24-hour hackathon showing overhead tape-maze extraction, A* route (Start → Pickup → Dropoff) and PID telemetry.', '24 小时黑客松现场实时调试画面：头顶相机胶带迷宫提取、起点→取货→卸货 A* 路径与 PID 遥测。'),
      },
      {
        src: '/images/hackabot-2025-mona.webp',
        width: 1440,
        height: 1143,
        alt: t('MONA differential-drive robot carrying a 3D-printed ArUco marker mount and NRF24L01 wireless transceiver', '加装 3D 打印 ArUco 标记支架与 NRF24L01 无线收发模块的 MONA 差速机器人'),
        caption: t('MONA differential-drive robot fitted with a 3D-printed ArUco marker mount and NRF24L01 radio transceiver.', '加装 3D 打印 ArUco 标记座与 NRF24L01 无线模块的 MONA 差速机器人。'),
      },
    ],
    game: { title: t('Delivery race', '配送竞速'), goal: t('Follow the tape from Start to Pickup to Dropoff ahead of the autopilot ghost.', '沿胶带依次到达起点、取货点、卸货点，先于自动驾驶影子完成。') },
    caption: t('Overhead view: Start → Pickup → Dropoff', '俯视图：起点 → 取货 → 卸货'), labels: [t('Start', '起点'), t('Pickup', '取货'), t('Dropoff', '卸货')],
  },
  {
    id: 'puzzlethon-2024', title: t('Line tracking and traffic signs', '循迹与交通标志识别'),
    context: t('NVIDIA PuzzleThon, Manchester Robotics and UoM', 'NVIDIA PuzzleThon，Manchester Robotics 与曼彻斯特大学'), date: t('Apr. 2023', '2023.04'), award: t('Second prize', '二等奖'),
    blurb: t("An autonomous PuzzleBot (Jetson Nano, ROS) must drive an unseen track with no human input: follow the line, obey red and green lights and act on direction signs.", "自主 PuzzleBot（Jetson Nano、ROS）须在未知赛道上无人干预地行驶：循线、遵守红绿灯、按方向标志动作。"),
    part: t('colour filtering and masking, line following and sign recognition', '颜色滤波与掩膜、循迹和标志识别'),
    steps: [
      [t("Perception", "感知"), t("A hardware GStreamer pipeline keeps camera latency low. The line centroid comes from a thresholded region of interest at the bottom of the frame; signs are segmented in HSV, perspective-rectified and classified from their pixel distribution; lights are found with HSV masks and a Hough circle transform after brightness normalisation.", "相机经 GStreamer 硬件管线低延迟采集。循线取画面底部感兴趣区域二值化后的质心；方向标志经 HSV 分割、透视校正，再按像素分布分类；信号灯先做亮度归一化，再以 HSV 掩膜和霍夫圆变换检测。")],
      [t("Architecture", "架构"), t("Perception and control run as separate ROS nodes: the perception node publishes line position, sign and light state on three topics, and the controller subscribes and latches the latest detections.", "感知与控制拆为两个 ROS 节点：感知节点在三个话题上发布线位置、标志与信号灯状态，控制节点订阅并锁存最新检测结果。")],
      [t("Control", "控制"), t("The controller steers proportionally on the line error and executes timed manoeuvres: a hold at red, differential-speed turns on left and right signs.", "控制节点按线偏差比例转向，并执行定时机动：红灯停车，左、右转标志时差速转向。")],
    ],
    facts: [
      t("Normalising brightness before colour thresholding kept light detection stable under changing room lighting.", "颜色阈值前先归一化亮度，环境光变化时信号灯检测依然稳定。"),
    ],
    stack: ['ROS', 'Python', 'OpenCV', 'Jetson Nano'],
    links: [{ href: 'https://www.linkedin.com/posts/manchesterrobotics-puzzlebot-autonomousdriving-ugcPost-7344312943968223232-FV-K/', label: t('Related post', '相关帖子') }],
    photos: [
      {
        src: '/images/puzzlethon-2023-award.webp',
        width: 1440,
        height: 1079,
        alt: t('NVIDIA PuzzleThon Second Prize presentation in a lecture room at The University of Manchester', '曼彻斯特大学报告厅内的 NVIDIA PuzzleThon 二等奖颁奖与答辩现场'),
        caption: t('NVIDIA PuzzleThon Second Prize presentation at The University of Manchester.', '曼彻斯特大学 NVIDIA PuzzleThon 二等奖颁奖与答辩现场。'),
      },
      {
        src: '/images/puzzlethon-2023-bot.webp',
        width: 1440,
        height: 1080,
        alt: t('Autonomous PuzzleBot robot with NVIDIA Jetson Nano compute module, CSI camera ribbon and differential-drive wheels', '搭载 NVIDIA Jetson Nano 计算模块、CSI 摄像头与差速轮的 PuzzleBot 自主小车'),
        caption: t('Autonomous PuzzleBot powered by NVIDIA Jetson Nano with CSI ribbon camera and differential drive.', '基于 NVIDIA Jetson Nano 与 CSI 相机的 PuzzleBot 自主行驶平台。'),
      },
      {
        src: '/images/puzzlethon-2023-vision.webp',
        width: 1440,
        height: 1080,
        alt: t('Laptop displaying OpenCV HSV mask windows beside the physical PuzzleThon track and miniature traffic signs', '实体 PuzzleThon 赛道与微缩交通标志旁的笔记本屏幕，显示 OpenCV HSV 掩膜实时调参窗口'),
        caption: t('Trackside GStreamer and OpenCV HSV mask tuning in front of the physical track and traffic signs.', '实体赛道与交通标志旁的 GStreamer 采集及 OpenCV HSV 掩膜实时整定。'),
      },
    ],
    game: { title: t('Sign recognition', '标志识别'), goal: t('Classify each light or sign as stop, slow or go before it reaches the car.', '在标志到达车前判断：停车、减速或通行。') },
    caption: t('Camera view: line strip, sign regions, light', '摄像头画面：找线窄带、标志分区、信号灯'), labels: [t('light', '信号灯'), t('sign', '标志'), t('stop 2 s', '停 2 秒')],
  },
  {
    id: 'traffic-cones', title: t('Smart traffic cones', '智能交通锥'),
    context: t('Third-year individual project, The University of Manchester', '本科三年级个人项目，曼彻斯特大学'), date: t('Sept. 2023 – May 2024', '2023.09—2024.05'),
    blurb: t("Robotic traffic cones that deploy themselves: four cone vehicles, one leader and three followers, queue at a set spacing and reproduce the leader’s route, directed from a handheld controller over an 802.15.4 radio network.", "可自主布设的机器人交通锥：四台锥桶车（一台领航、三台跟随）按设定间距列队并复现领航车的路线，由手持控制器经 802.15.4 无线网络指挥。"),
    part: t('all of it: the ESP32-S3 control board, the ESP32 and STM32 firmware, the radio protocol, the control loops and the experiments', 'ESP32-S3 控制板、ESP32 和 STM32 固件、无线协议、控制回路和实验，全部独立完成'),
    steps: [
      [t("Command", "指令"), t("A handheld STM32 controller sends commands over XBee (802.15.4) to the leader, which broadcasts them to the group by vehicle ID. A busy/idle flag and an end-of-frame marker arbitrate the half-duplex link so commands and telemetry never collide.", "手持 STM32 控制器经 XBee（802.15.4）把指令发给领航车，再按车辆 ID 广播给全组；半双工链路以忙闲标志和帧结束标记仲裁，指令与遥测互不冲突。")],
      [t("Spacing", "间距保持"), t("Each follower measures the gap to the vehicle ahead ultrasonically and regulates it with a distance PID, cascaded over per-wheel speed PID on the encoders.", "每台跟随车以超声测量与前车的间距，由距离 PID 调节，内环为基于编码器的轮速 PID。")],
      [t("Deployment", "布设"), t("The leader logs encoder counts for every straight and turn of the route and transmits the sequence; the followers replay it to take up the same formation.", "领航车记录路线中每段直行与转弯的编码器计数并发送，跟随车按序列复现，形成相同的布设队形。")],
    ],
    facts: [
      t("A custom ESP32-S3 board integrates the XBee radio, TB6612 motor driver, OLED, ultrasonic interface and a multi-rail power supply; layout faults found at bring-up were fixed in the next revision.", "自研 ESP32-S3 主控板集成 XBee 无线、TB6612 电机驱动、OLED、超声接口和多路电源；调试中发现的布局问题在下一版改正。"),
    ],
    stack: ['ESP32-S3', 'STM32', 'XBee 802.15.4', 'PCB', 'PID'],
    links: [{ href: 'https://github.com/Daihaolin201/Smart-TrafficCones', label: t('Code on GitHub', 'GitHub 代码库') }],
    photos: [
      {
        src: '/images/traffic-cones-boards.webp',
        width: 1440,
        height: 806,
        alt: t('Handheld STM32 Mbed LCD controller beside a custom ESP32-S3 control PCB, Digi XBee S2C (802.15.4) radio and USB adapter board', '手持 STM32/Mbed 液晶控制器与自研 ESP32-S3 主控 PCB、Digi XBee S2C（802.15.4）无线模块与 USB 转接座并排实物'),
        caption: t('Handheld STM32/Mbed LCD controller alongside the custom-designed ESP32-S3 control PCB, Digi XBee S2C (802.15.4) radio and USB adapter board.', '手持 STM32/Mbed 控制器与自研 ESP32-S3 主控 PCB、Digi XBee S2C（802.15.4）无线模块与 USB 转接座。'),
      },
      {
        src: '/images/traffic-cones-chassis.webp',
        width: 1440,
        height: 1080,
        alt: t('Assembled autonomous traffic-cone vehicle chassis with front ultrasonic rangefinder and motor-control stack', '组装完成的自主交通锥小车底盘，装有前置超声测距模块与电机驱动控制栈'),
        caption: t('Assembled autonomous cone-vehicle chassis with ultrasonic rangefinder and motor-control stack.', '组装完成的自主交通锥底盘、超声测距与驱动控制栈。'),
      },
      {
        src: '/images/traffic-cones-ranging.webp',
        width: 1440,
        height: 1080,
        alt: t('Benchtop ultrasonic ranging and distance-PID calibration setup for the smart traffic cones', '用于智能交通锥的桌面超声测距与距离 PID 标定实验装置'),
        caption: t('Benchtop ultrasonic spacing and distance-PID calibration setup.', '超声车距测量与距离 PID 标定实验。'),
      },
    ],
    game: { title: t('Lane closure', '车道封闭'), goal: t('Dispatch every cone to its slot before the car reaches the work zone.', '在车辆到达施工区前，将锥桶全部派往指定位置。') },
    caption: t('Handheld controller, 802.15.4 link, leader (4) and three followers', '手持控制器、802.15.4 链路、领航车（4）与三台跟随车'), labels: ['STM32', 'ESP32-S3 × 4', 'XBee', t('ultrasonic', '超声'), t('route as encoder counts', '以编码器计数记录路线')],
  },
  {
    id: 'esp-buggy', title: t('ESP buggy', 'ESP 自主循迹小车'),
    context: t('Embedded Systems Project, The University of Manchester', '嵌入式系统项目，曼彻斯特大学'), date: t('Sept. 2022 – May 2023', '2022.09—2023.05'),
    award: t('Third prize', '三等奖'),
    blurb: t("An autonomous line-following buggy on an STM32F401 (Mbed C++) for a course with slopes, a 180° turnaround and a controlled stop, built by a team of five from a custom sensor board up.", "基于 STM32F401（Mbed C++）的自主循迹小车，赛道包含坡道、180° 掉头与受控停车；五人团队从自制传感器板做起。"),
    part: t('circuit design and the sensor board (three revisions in Altium), software, and the system summary in the final report', '电路设计和传感器板（Altium 迭代三版）、软件，以及期末报告的系统部分'),
    steps: [
      [t("Sensing", "传感"), t("Six TCRT5000 reflective sensors feed LM393 comparators whose reference is derived from the supply, so thresholds track battery droop without ADC calibration. The sensor pattern maps to a weighted line error.", "六路 TCRT5000 反射式传感器接 LM393 比较器，参考电压取自同一电源，阈值随电池电压同步变化，无需 ADC 标定；传感器组合映射为加权偏差。")],
      [t("Control", "控制"), t("A PD loop on the line error sets the wheel-speed differential, and a PI loop on quadrature-encoder velocity holds speed on slopes; gains were tuned from Ziegler–Nichols starting values.", "PD 回路由偏差计算两轮差速，正交编码器测速的 PI 回路在坡道上稳住车速；增益以 Ziegler–Nichols 为起点整定。")],
      [t("State machine", "状态机"), t("A finite-state machine (hold, follow, turn-around, stop) is driven by Bluetooth LE commands. The turnaround spins until the centre sensor reacquires the line, independent of floor friction.", "有限状态机（待命、循迹、掉头、停车）由蓝牙 LE 指令驱动；掉头时原地旋转直至中间传感器重新捕获黑线，不受地面摩擦影响。")],
    ],
    facts: [
      t("Two sensors are staggered so one always covers the line across a break, with no extra logic.", "两路传感器错位布置，断线处始终有一路压线，无需额外逻辑。"),
      t("Third overall in the heats. Moving the battery forward and a lighter T-shaped chassis stopped the front lifting at speed.", "预赛总排名第三。电池前移并改用更轻的 T 形底盘，消除了高速时的车头抬起。"),
    ],
    stack: ['STM32', 'Mbed C++', 'Altium PCB', 'PID', 'BLE'],
    links: [],
    photos: [
      {
        src: '/images/esp-buggy-hall.webp',
        width: 1440,
        height: 1080,
        alt: t('Team standing beside the line-following track in Sackville Street Great Hall holding the STM32F401 buggy', '团队手持 STM32F401 循迹小车在曼大 Sackville Street 大礼堂正式赛道旁合影'),
        caption: t('Team beside the Sackville Street Great Hall competition track with the STM32F401 line-following buggy (Third Prize).', '团队在曼大礼堂正式赛道旁与 STM32F401 自主循迹小车合影（三等奖）。'),
        focus: 'team',
      },
      {
        src: '/images/esp-buggy-chassis.webp',
        width: 1440,
        height: 1080,
        alt: t('Assembled STM32F401 line-following buggy with front-mounted custom sensor board and T-shaped chassis', '搭载前置自制传感器板与 T 形底盘的 STM32F401 自主循迹小车整车'),
        caption: t('Assembled STM32F401 buggy showing the front-mounted custom sensor board and T-chassis layout.', '搭载前置自制传感器板与 T 形配重底盘的 STM32F401 循迹小车。'),
      },
      {
        src: '/images/esp-buggy-pcb.webp',
        width: 1440,
        height: 1080,
        alt: t('Close-up of the custom TCRT5000 reflective sensor array and LM393 comparator PCB designed in Altium', '使用 Altium 设计的 TCRT5000 反射式光电传感阵列与 LM393 比较器自制 PCB 特写'),
        caption: t('Custom TCRT5000 reflective sensor array and LM393 comparator PCB designed in Altium.', '使用 Altium 设计的 TCRT5000 反射式光电传感阵列与 LM393 比较器 PCB。'),
      },
    ],
    game: { title: t('Buggy PID tuning', '循迹小车 PID 整定'), goal: t('Find one gain set that completes all three tracks without leaving the line.', '找到一组增益，使小车不出线跑完三条赛道。') },
    caption: t('Six sensors, PD and PI loops, Bluetooth turn', '六个传感器、PD 与 PI 回路、蓝牙掉头'), labels: [t('6 sensors', '6 个传感器'), 'PD + PI', t('BLE turn', '蓝牙掉头')],
  },
  {
    id: 'mengfu-exoskeleton', title: t('Cable-Driven Upper-Limb Assistive Exoskeleton', '穿戴式上肢绳驱助力外骨骼'),
    context: t('Shanghai Mengfu Education Technology Co., Ltd.', '上海梦浮教育科技公司'), date: t('Aug. 2023', '2023.08'),
    blurb: t("A wearable electromechanical prototype for carrying and upper-limb lifting assistance: a back-mounted motor drum and pulley group transmits assistive torque through Bowden cables to twin arm cuffs, controlled by a waist-mounted embedded switch box with travel-limit protection.", "面向搬运与上肢抬举辅助的穿戴式机电原型：背部集成电机卷筒与导向滑轮组，经鲍登线与拉索向双臂护具传递辅助力矩，由腰部嵌入式控制盒完成按键与负载触发及限位保护。"),
    part: t('mechanical–electrical integration, cable routing, motor drive and limit-protection firmware', '机电集成、拉索路径、电机驱动与限位保护固件'),
    steps: [
      [t("Cable transmission", "绳驱传动"), t("A back-mounted brushless motor turns a spool drum that tensions paired Bowden cables routed over shoulder guide pulleys, keeping actuator mass near the torso rather than on the arms.", "背部电机驱动卷筒拉紧成对鲍登线，经肩部导向滑轮把辅助拉力传递至双臂，将执行器重量集中在躯干而非手臂末端。")],
      [t("Frame & cuffs", "背架与双臂机构"), t("A contoured thoracic–lumbar brace carries the stainless steel spine plate, shoulder brackets and side tension assemblies so reaction forces distribute across the back and waist.", "贴合胸腰部的背架承载不锈钢背板、肩部支架与两侧张力组件，使反作用力均匀分散至背部与腰部。")],
      [t("Safety control", "嵌入式安全控制"), t("A waist-mounted control unit reads manual trigger inputs and monitors cable travel limits and battery supply, cutting motor drive cleanly when end-stops or over-current thresholds trigger.", "腰部控制盒采集按键触发信号并监测拉索行程限位与电池供电，在触及限位或过流阈值时及时切断驱动输出。")],
    ],
    facts: [
      t("Separating the motor drum onto the dorsal spine plate keeps both upper arms light during repeated lifting.", "将电机卷筒布置在背部支板上，在反复抬举过程中保持双臂轻量化。"),
      t("Modular 3D-printed pulley housings and battery cradle allow quick cable tensioning and field swaps during trials.", "模块化 3D 打印滑轮座与电池托架便于测试期间快速调整拉索张紧度与更换电池。"),
    ],
    stack: ['STM32', 'Bowden Cable', 'BLDC Drive', '3D Printing', 'LiPo'],
    links: [],
    photos: [
      {
        src: '/images/mengfu-exoskeleton-back.webp',
        width: 1440,
        height: 1079,
        alt: t('Back view of the wearable upper-limb exoskeleton showing the motor pulley drum, twin guide arms and battery control box', '穿戴式上肢外骨骼背部实拍，展示电机卷筒、双侧导向臂与电池控制盒'),
        caption: t('Back-mounted motor pulley drum, twin guide arms and battery control assembly.', '背部电机卷筒、双侧导向臂与电池控制盒总成。'),
      },
      {
        src: '/images/mengfu-exoskeleton-side.webp',
        width: 1079,
        height: 1440,
        alt: t('Side view of the wearable back frame, waist-mounted switch unit and upper-arm cable routing', '穿戴式背架侧面视图，展示腰部开关控制盒与手臂拉索走线'),
        caption: t('Side profile of the wearable frame, waist control unit and arm cable routing.', '侧面穿戴背架、腰部控制单元与手臂拉索路径。'),
      },
    ],
    game: { title: t('Cable assist balance', '拉索配平助力'), goal: t('Match assist torque to changing payloads without snapping a cable or stalling the lift.', '随负载变化实时调节拉索助力，在不超限拉断且不失速的前提下完成抬举。') },
    caption: t('Dorsal motor drum, Bowden cables, waist limit-protection unit', '背部卷筒、鲍登线传动与腰部限位控制'),
    labels: [t('Cable drive', '绳驱传动'), t('Arm cuffs', '双臂护具'), t('Limit cut-off', '限位保护')],
  },
  {
    id: 'mengfu-wallclimber', title: t('Eight-Servo Linkage Wall-Climbing Robot', '八舵机连杆负压爬墙机器人'),
    context: t('Shanghai Mengfu Education Technology Co., Ltd.', '上海梦浮教育科技公司'), date: t('Aug. 2023', '2023.08'),
    blurb: t("A multi-legged vertical wall-climbing prototype built around eight high-torque bus servos, a lightweight timber-and-bracket frame and a negative-pressure suction cavity. Coordinated alternating-leg phase interpolation keeps adhesion stable while stepping across smooth vertical surfaces.", "基于八路高扭矩舵机、轻量化连杆机架与腹部负压吸附腔体搭建的垂直面爬墙机器人原型。通过多通道相位插值编排交替抬腿步态，在光滑墙面行进中保持负压吸附与重心稳定。"),
    part: t('mechanical linkage assembly, suction sealing checks, power distribution and multi-channel Arduino gait firmware', '连杆底盘装配、负压吸附密封验证、电源分配及 Arduino 多通道步态固件调试'),
    steps: [
      [t("Linkage & chassis", "双自由度连杆与轻量化机架"), t("Four two-degree-of-freedom linkage legs mount symmetrically around a cut plywood deck carrying the 12 V LiPo pack, controller stack and pneumatic tubing to keep mass close to the wall.", "四肢双自由度连杆机构对称布局在轻量化木质机架四周，将 12 V 锂电池、控制板与气管紧凑贴近墙面以减小倾覆力矩。")],
      [t("Vacuum adhesion & balance", "负压吸附密封与抗倾覆设计"), t("A compliant abdominal suction cavity maintains holding pressure while diagonal leg pairs lift and advance in turn, keeping the centre of mass inside the active support polygon.", "腹部负压吸附腔配合柔性密封裙边提供持续吸附力，交替抬腿期间将整机重心约束在支撑多边形内以防止仰翻。")],
      [t("PWM gait scheduling", "多通道舵机相位插值步态"), t("An Arduino host schedules eight servo channels with synchronised PWM phase interpolation and dwell margins so suction re-engages before the opposite leg pair unloads.", "Arduino 主控通过多通道舵机 PWM 相位插值与驻留裕量调度八路执行器，确保支撑脚重新吸牢后再卸载对侧腿部。")],
    ],
    facts: [
      t("Separating servo logic power from high-current actuator rails prevented brown-outs during simultaneous leg transitions.", "将控制逻辑供电与舵机大电流电源轨分离，避免了多舵机同时换向时的欠压复位。"),
    ],
    stack: ['Arduino', '8 × Bus Servos', 'PWM Gait', 'Vacuum Adhesion', '12 V LiPo'],
    links: [],
    photos: [
      {
        src: '/images/mengfu-wallclimber.webp',
        width: 810,
        height: 1440,
        alt: t('Top view of the eight-servo linkage wall-climbing robot showing the plywood deck, 12 V LiPo battery, Arduino controller, bus servos and suction tubing', '八舵机连杆负压爬墙机器人俯视实拍，展示木质机架、12 V 锂电池、Arduino 控制板、总线舵机与负压气管'),
        caption: t('Eight-servo linkage wall-climbing robot chassis with 12 V LiPo battery, Arduino controller and pneumatic suction lines.', '八舵机连杆负压爬墙机器人底盘、12 V 锂电池、Arduino 控制器与负压吸附管路。'),
      },
    ],
    game: { title: t('Wall-climber gait', '负压爬墙步态'), goal: t('Balance vacuum suction and alternating leg phase to climb four wall surfaces without slipping or tipping.', '协调负压吸附强度与交替抬腿相位，在四段墙面攀爬中避免打滑或倾覆。') },
    caption: t('Four 2-DOF linkage legs, abdominal vacuum cavity and Arduino PWM gait scheduler', '四肢双自由度连杆、腹部负压腔与 Arduino PWM 步态调度'),
    labels: [t('8-servo linkage', '双自由度连杆'), t('Vacuum seal', '负压抗倾覆'), t('PWM gait', '相位插值步态')],
  },
  {
    id: 'mengfu-quadrotor', title: t('M8N-GPS Autonomous Quadrotor UAV', 'M8N GPS 导航四旋翼无人机'),
    context: t('Shanghai Mengfu Education Technology Co., Ltd.', '上海梦浮教育科技公司'), date: t('Aug. 2023', '2023.08'),
    blurb: t("A custom X-frame quadrotor UAV integrating brushless ESC power distribution, a raised u-blox M8N GPS and magnetometer module, a six-channel FS-iA6B radio link with failsafe and cascaded attitude/position PID hover tuning.", "自制 X 型四旋翼无人机样机：集成无刷电调与配电布线、抬高式 u-blox M8N GPS/磁罗盘模块、FS-iA6B 六通道遥控失控保护链路，并完成姿态内环与位置定高外环的串级 PID 整定与悬停实测。"),
    part: t('airframe wiring, ESC calibration, M8N GPS/compass mounting, FS-iA6B failsafe setup and PID hover tuning', '机架与配电布线、电调校准、M8N GPS/罗盘安装调试、FS-iA6B 失控保护配置及 PID 悬停整定'),
    steps: [
      [t("Airframe & power", "X 型机架与电调动力分配"), t("A symmetric 450-class X-frame carries four brushless motors and ESCs routed through an integrated power-distribution board and XT60 LiPo feed, balancing thrust symmetry and centre of gravity.", "对称 X 型四旋翼机架搭载四套无刷电机与电调，经配电板与 XT60 锂电接口统一供电与动力分配，保证推力对称与重心居中。")],
      [t("M8N GPS & RC failsafe", "M8N 导航融合与失控保护"), t("A raised mast isolates the u-blox M8N GPS and electronic compass from high-current motor leads, paired with a six-channel FS-iA6B receiver configured for signal-loss failsafe.", "通过立杆抬高 u-blox M8N GPS 与电子罗盘以避开大电流线束磁干扰，并配合 FS-iA6B 六通道遥控接收机配置失联保护链路。")],
      [t("Cascaded PID hover", "串级 PID 整定与悬停实测"), t("Inner-loop roll, pitch and yaw rate PID gains are tuned before outer-loop altitude and position hold so the aircraft rejects wind disturbances cleanly during hover trials.", "先整定横滚、俯仰与偏航姿态内环 PID，再叠加定高与位置外环控制，在悬停实测中平稳抑制阵风扰动。")],
    ],
    facts: [
      t("Raising the M8N compass dome above the battery and distribution plate reduced heading drift under high throttle.", "将 M8N 磁罗盘抬高布置于电池与配电板上方，显著减小了大油门工况下的航向磁偏漂移。"),
    ],
    stack: ['u-blox M8N GPS', 'FS-iA6B RC', 'BLDC ESC', 'Cascaded PID', 'LiPo'],
    links: [],
    photos: [
      {
        src: '/images/mengfu-quadrotor.webp',
        width: 810,
        height: 1440,
        alt: t('Side profile of the custom red-and-white X-frame quadrotor UAV with raised M8N GPS mast, orange LiPo pack and XT60 power lead', '红白 X 型机架四旋翼无人机侧面实拍，展示抬高式 M8N GPS 立杆、橙色锂电池与 XT60 供电线'),
        caption: t('Symmetric X-frame quadrotor airframe, brushless power distribution, LiPo pack and raised M8N GPS mast.', 'X 型四旋翼整机机架、配电布线、锂电池与抬高式 M8N GPS 立杆。'),
      },
      {
        src: '/images/mengfu-quadrotor-gps.webp',
        width: 1080,
        height: 1440,
        alt: t('Top close-up of the u-blox M8N GPS and compass dome, orange LiPo battery and FS-iA6B six-channel receiver on the quadrotor frame', '四旋翼顶部特写：u-blox M8N GPS/电子罗盘模块、橙色锂电池与 FS-iA6B 六通道接收机'),
        caption: t('Top close-up of the u-blox M8N GPS/compass module, LiPo battery and FS-iA6B six-channel radio receiver.', '顶部 M8N GPS/电子罗盘模块、锂电池与 FS-iA6B 六通道遥控接收机特写。'),
      },
    ],
    game: { title: t('Quadrotor hover hold', '四旋翼定点悬停'), goal: t('Tune attitude and position PID damping to hold the quadrotor inside the hover zone under wind gusts.', '在阵风扰动下调节姿态与位置 PID 参数，将四旋翼稳在目标悬停区内。') },
    caption: t('X-frame ESC power distribution, u-blox M8N GPS/FS-iA6B link and cascaded hover PID', 'X 型机架电调分配、M8N GPS/FS-iA6B 链路与串级悬停 PID'),
    labels: [t('X-frame & ESC', '机架与电调'), t('M8N · FS-iA6B', '导航与失控保护'), t('Cascaded PID', '串级悬停 PID')],
  },
  {
    id: 'mengfu-gravity-car', title: t('IMU Tilt-Controlled Wireless Vehicle', 'IMU 重力倾角无线遥控小车'),
    context: t('Shanghai Mengfu Education Technology Co., Ltd.', '上海梦浮教育科技公司'), date: t('Jun. 2023', '2023.06'),
    blurb: t("A two-wheel differential robot car driven by handheld IMU pitch-and-roll gestures over a wireless UART link. An Arduino UNO chassis controller renders live link and range telemetry on a 1602 LCD and invokes HC-SR04 ultrasonic auto-braking near obstacles.", "采用手持三轴 IMU 倾角手势无线控制的双轮差速小车：发射端解算俯仰与横滚倾角经无线串口下发，车载 Arduino UNO 在 1602 LCD 上实时回显遥测状态，并结合前置 HC-SR04 超声波模块实现近距自动刹停防撞。"),
    part: t('handheld IMU transmitter, wireless framing, Arduino UNO motor mixing, 1602 LCD telemetry and HC-SR04 braking logic', '手持 IMU 发射端、无线帧校验、Arduino UNO 差速混控、1602 LCD 遥测及 HC-SR04 超声防撞逻辑'),
    steps: [
      [t("IMU tilt sensing", "三轴倾角解算与死区滤波"), t("A handheld breadboard transmitter samples three-axis accelerometer and gyroscope readings to compute pitch and roll tilt, applying dead-zone filtering to suppress hand jitter near neutral.", "手持端实时采集三轴加速度与陀螺仪数据解算俯仰和横滚倾角，通过死区滤波抑制中立位附近的手部微颤。")],
      [t("Wireless link & LCD", "无线串口校验与 1602 LCD 回显"), t("Framed tilt commands stream over a low-latency wireless serial link with checksum validation, while the onboard 1602 LCD displays current motion mode, link status and obstacle distance.", "倾角指令经低时延无线串口加校验帧发送至车端，车载 1602 LCD 实时回显运动状态、链路状态与前方测距读数。")],
      [t("Differential mix & braking", "差速混控与超声波防撞"), t("Arduino UNO mixes pitch and roll into dual DC motor PWM commands and overrides forward drive automatically whenever the front HC-SR04 ultrasonic sensor detects a close obstacle.", "Arduino UNO 将俯仰与横滚量混控为双直流电机 PWM 输出，并在前置 HC-SR04 超声波检测到近距障碍时自动刹停。")],
    ],
    facts: [
      t("Adding a neutral tilt dead-zone and frame checksum prevented accidental creeping when setting the handheld transmitter down.", "增加中立区倾角死区与串口帧校验，避免了放下手持发射端或误码时车体误动。"),
    ],
    stack: ['Arduino UNO', 'IMU', 'Wireless UART', '1602 LCD', 'HC-SR04'],
    links: [],
    photos: [
      {
        src: '/images/mengfu-gravity-car.webp',
        width: 1080,
        height: 1440,
        alt: t('IMU tilt-controlled differential robot car with 1602 LCD display beside the handheld breadboard IMU wireless transmitter', '带 1602 液晶遥测屏的 IMU 重力倾角无线遥控小车及手持面包板发射端'),
        caption: t('Differential robot car with 1602 LCD telemetry alongside the handheld breadboard IMU wireless transmitter.', '车载 1602 LCD 遥测差速小车与手持面包板 IMU 无线发射端。'),
      },
      {
        src: '/images/mengfu-gravity-car-top.webp',
        width: 1080,
        height: 1440,
        alt: t('Top view of the acrylic chassis showing the Arduino UNO controller, 1602 LCD screen, 9 V battery, wireless serial transceiver and front HC-SR04 ultrasonic sensor', '底盘俯视实拍：Arduino UNO 主控、1602 LCD 状态屏、9 V 电池、无线透传模块与前置 HC-SR04 超声波测距模块'),
        caption: t('Top view of the Arduino UNO mainboard, 1602 LCD status display, wireless serial transceiver and front HC-SR04 ultrasonic module.', 'Arduino UNO 主控、1602 LCD 状态屏、无线透传模块与 HC-SR04 超声波测距底盘俯视。'),
      },
    ],
    game: { title: t('Tilt steering & braking', '倾角转向与超声防撞'), goal: t('Use pitch and roll tilt to navigate past obstacles and stop cleanly with HC-SR04 range protection.', '通过俯仰与横滚倾角控制差速绕障，并依靠 HC-SR04 超声波测距完成安全刹停。') },
    caption: t('Handheld IMU transmitter, wireless UART with 1602 LCD echo and HC-SR04 differential brake', '手持 IMU 发射端、无线串口与 1602 LCD 回显及 HC-SR04 差速防撞'),
    labels: [t('IMU tilt TX', '倾角解算滤波'), t('UART · 1602 LCD', '无线校验回显'), t('PWM · HC-SR04', '差速与超声防撞')],
  },
  {
    id: 'mengfu-solar-thermal', title: t('Closed-Loop Solar Thermal Collector Controller', '太阳能集热器智能温控装置'),
    context: t('Shanghai Mengfu Education Technology Co., Ltd.', '上海梦浮教育科技公司'), date: t('Jul. 2023', '2023.07'),
    blurb: t("An automated temperature-control unit for a solar thermal collector and storage tank: multi-point waterproof sensors drive hysteresis-based circulation pump and solenoid valve actuation with dry-burn relief and anti-freeze safety interlocks.", "面向太阳能集热阵列与储水箱的闭环温控装置：通过多点防水温度探头采集集热端与水箱温差，结合迟滞控制律驱动循环水泵与电磁阀联动，并集成防干烧过温泄放与低温防冻循环保护。"),
    part: t('multi-point temperature acquisition, differential hysteresis control firmware, pump/valve relay driving and bench validation', '多点温度采集电路、温差迟滞控制固件、水泵与电磁阀继电器驱动及箱体联调测试'),
    steps: [
      [t("Multi-point sensing", "多点防水温度传感采集"), t("Waterproof temperature probes monitor both the vacuum-tube collector manifold and the insulated storage tank simultaneously, filtering sensor noise before passing readings to the controller.", "在真空管集热阵列与保温储水箱布置多点防水温度探头，经滤波校准后实时送入主控器计算温差。")],
      [t("Differential pump loop", "温差迟滞闭环联动控制"), t("A differential temperature hysteresis loop switches the circulation pump and solenoid valve only when collector-to-tank gain exceeds the turn-on band, avoiding rapid relay chatter under passing clouds.", "采用集热器—水箱温差迟滞闭环控制律，仅在有效温差高于开启阈值时联动循环水泵与电磁阀，避免云层遮挡引起频繁启停。")],
      [t("Safety interlocks", "防干烧与低温防冻联锁"), t("Hardware and firmware interlocks vent excess heat when collector temperature nears the dry-burn ceiling and trigger brief circulation cycles when ambient temperature drops toward freezing.", "内置过温泄放防干烧保护与低温防冻循环联锁，在高温极限自动泄压降温、低温工况短时循环防冻裂。")],
    ],
    facts: [
      t("Adding hysteresis dead-bands between pump start and stop thresholds eliminated relay chattering during intermittent irradiance.", "在循环泵启停阈值间引入温差迟滞带，消除了间歇日照下的继电器抖动。"),
    ],
    stack: ['MCU', 'Waterproof Temp Probes', 'Hysteresis Control', 'Pump & Solenoid', 'Safety Interlock'],
    links: [],
    photos: [
      {
        src: '/images/mengfu-solar-collector.webp',
        width: 1440,
        height: 1080,
        alt: t('Team members beside the foil-insulated solar thermal collector test rig during closed-loop temperature controller verification', '团队在保温集热实验箱旁进行太阳能集热器智能温控装置闭环联调测试'),
        caption: t('Foil-insulated solar thermal collector test rig and team bench verification of the closed-loop controller.', '太阳能集热器智能温控装置保温集热箱与团队闭环联调现场。'),
        focus: 'team',
      },
    ],
    game: { title: t('Solar thermal loop', '太阳能温差循环控制'), goal: t('Adjust pump turn-on ΔT and safety mode under changing sunlight to heat the tank without dry-burn or freeze faults.', '在日照波动下调节循环泵温差阈值与安全模式，提升储热效率并防止干烧或冻裂。') },
    caption: t('Collector and tank temperature probes, differential hysteresis pump loop and safety interlocks', '集热与水箱多点测温、温差迟滞循环泵闭环与防干烧防冻联锁'),
    labels: [t('Multi-point temp', '多点防水测温'), t('ΔT pump loop', '温差迟滞闭环'), t('Thermal safety', '防干烧与防冻')],
  },
  {
    id: 'eeen20232-cleanroom-ic', title: t('Cleanroom Silicon-Wafer PMOS Chip Fabrication', '黄光无尘室硅晶圆 PMOS 芯片全流程制造'),
    context: t('EEEN20232 Microelectronic Components, The University of Manchester', '曼彻斯特大学 EEEN20232 微电子器件课程实验'), date: t('Feb. – Mar. 2023', '2023.02—2023.03'),
    blurb: t("Hands-on fabrication and wafer-level electrical characterisation of PMOS field-effect transistors and MOS capacitors on silicon wafers inside The University of Manchester yellow-light cleanroom, covering thermal oxidation, UV photolithography, wet etching, boron diffusion, aluminium metallisation and probe-station I–V / Agilent E4980A C–V testing.", "在曼彻斯特大学黄光无尘实验室全程参与硅晶圆上 PMOS 场效应晶体管与 MOS 电容器的微纳制造与电学表征：覆盖高温热氧化、黄光紫外光刻、湿法刻蚀、硼扩散掺杂、真空蒸镀铝金属化，以及探针台 I–V 与 Agilent E4980A 高频 C–V 实测。"),
    part: t('hands-on cleanroom wafer processing runs, mask alignment, probe-station I–V sweeps and Agilent E4980A C–V parameter extraction', '无尘室硅晶圆工艺实操、掩模对准曝光、探针台 I–V 扫描及 Agilent E4980A C–V 参数提取'),
    steps: [
      [t("Thermal oxidation & UV photolithography", "热氧化与黄光紫外光刻"), t("Cleaned n-type silicon wafers, grew a thermal SiO2 insulating oxide layer at high temperature, spin-coated and pre-baked photoresist, aligned photomasks under a microscope and exposed and developed patterns under yellow safe lighting.", "完成硅晶圆清洗与高温热生长二氧化硅（SiO2）绝缘层，随后在黄光安全灯下进行光刻胶旋涂前烘、掩模版显微对准、紫外曝光与显影图形化。")],
      [t("Wet etching, p-type diffusion & metallisation", "湿法刻蚀、P 型掺杂扩散与铝金属化"), t("Chemically etched oxide windows, performed high-temperature boron (p-type) source/drain diffusion, opened contact vias and patterned vacuum-evaporated aluminium electrodes across the die.", "经湿法化学刻蚀打开氧化层窗口，完成源漏区硼（p 型）高温扩散掺杂、引线接触孔刻蚀及真空蒸镀铝电极图形化。")],
      [t("Wafer-probe I–V & LCR C–V characterisation", "晶圆探针台 I–V 与 LCR C–V 电学表征"), t("Measured multi-pin PMOS threshold turn-on (I_D–V_GS) and saturation output curves (I_D–V_DS) on a wafer probe station, and swept high-frequency MOS C–V curves on an Agilent E4980A precision LCR meter to extract oxide capacitance and flat-band parameters.", "在晶圆探针台实测多引脚 PMOS 器件的 I_D–V_GS 阈值开启与 I_D–V_DS 饱和输出曲线，并用 Agilent E4980A 精密 LCR 表测得高频 MOS C–V 曲线以提取氧化层电容与平带参数。")],
    ],
    facts: [
      t("Extracted threshold voltage, oxide thickness and flat-band voltage directly from fabricated wafer dies rather than simulated models alone.", "直接基于亲手制备的硅晶圆裸片实测数据提取阈值电压、氧化层厚度与平带电压，验证了器件物理模型。"),
    ],
    stack: ['Yellow-Light Cleanroom', 'Thermal SiO2', 'UV Photolithography', 'Boron Diffusion', 'Agilent E4980A LCR'],
    links: [],
    photos: [
      {
        src: '/images/moment-cleanroom-ic.webp',
        width: 1440,
        height: 1080,
        alt: t('Lab group in cleanroom suits inside the yellow-light silicon microelectronics fabrication cleanroom at The University of Manchester', '身着洁净服的实验小组成员在曼彻斯特大学黄光无尘微电子实验室开展硅晶圆芯片制造实验'),
        caption: t('Yellow-light cleanroom silicon-wafer PMOS fabrication session (EEEN20232, The University of Manchester).', '曼彻斯特大学 EEEN20232 黄光无尘室硅晶圆 PMOS 芯片工艺实验现场。'),
        focus: 'team',
      },
    ],
    game: { title: t('PMOS wafer probe', 'PMOS 晶圆探针表征'), goal: t('Adjust gate bias V_GS and oxide thickness to inspect channel inversion and match target I_D–V_DS and C–V specs.', '调节栅压 V_GS 与栅氧厚度，实时观察硅沟道反型并匹配目标 I_D–V_DS 与 C–V 指标。') },
    caption: t('Thermal SiO2 lithography, boron diffusion/Al metallisation and PMOS I–V / C–V wafer probing', '热氧化光刻、硼扩散与铝金属化截面工艺及 PMOS 探针台 I–V / C–V 表征'),
    labels: [t('Oxide & UV litho', '热氧化与光刻'), t('Diffusion & Al', '刻蚀掺杂金属化'), t('I–V & E4980A C–V', '探针 I–V / C–V')],
  },
  {
    id: 'campus-map-nfc-pcb', title: t('Custom Campus-Map 13.56 MHz Passive NFC PCB', '自研曼大校园路网 13.56 MHz 无源 NFC 电路板'),
    context: t('Independent Hardware Design, Manchester', '独立硬件设计与打样（曼彻斯特）'), date: t('Mar. 2023', '2023.03'),
    blurb: t("An independently designed and fabricated two-layer 13.56 MHz passive NFC circuit card: the front renders a vectorised University of Manchester campus road map and building footprints in copper and silkscreen, while the rear integrates a tuned planar spiral antenna coil, NFC tag IC pads and a 5 cm millimetre scale.", "独立设计与打样的双层 13.56 MHz 无源 NFC 校园地图电路板：正面以铜箔与丝印分层绘制曼彻斯特大学校园路网与建筑轮廓，背面集成阻抗匹配的平面螺旋感应线圈、NFC 标签芯片焊盘与 5 cm 刻度标尺，免电池即可被手机近场读写。"),
    part: t('13.56 MHz planar coil sizing, schematic and two-layer PCB layout, vector campus-map silkscreen and smartphone NDEF testing', '13.56 MHz 平面线圈计算、原理图与双层 PCB 布局、校园路网矢量丝印绘制及手机 NDEF 读写实测'),
    steps: [
      [t("13.56 MHz planar coil", "13.56 MHz 平面螺旋线圈匹配"), t("Calculated turn count, trace width and inter-turn spacing for a rectangular planar spiral inductor on FR-4 so its inductance resonates with the NFC tag IC internal capacitance at 13.56 MHz.", "在 FR-4 基板上计算矩形平面螺旋电感线圈的匝数与线宽线距，与 NFC 标签芯片片上电容实现 13.56 MHz 谐振阻抗匹配。")],
      [t("Campus-map silkscreen & PCB", "校园路网矢量丝印与制版工艺"), t("Layered vectorised University of Manchester campus roads and building outlines across front copper and silkscreen under matte soldermask, and added a 5 cm millimetre scale along the rear edge.", "将曼大校园路网与建筑轮廓分层绘制到正面铜皮与丝印层并采用哑光阻焊制版，背面边缘集成 5 cm 毫米刻度与焊盘布局。")],
      [t("Passive RF harvest & NDEF test", "无源射频取电与 NDEF 读写实测"), t("Verified battery-free near-field energy harvesting and reliable smartphone NFC reading and writing of NDEF contact and campus-navigation payloads across the fabricated batch.", "实测验证免电池近场射频取电唤醒，通过常规智能手机稳定完成 NDEF 名片与校园导航载荷的读写。")],
    ],
    facts: [
      t("Tuning coil turns and trace spacing kept the passive card readable through standard smartphone NFC readers without external batteries.", "合理控制平面线圈匝数与线距，使无源电路板无需电池即可被常规手机 NFC 稳定读取。"),
    ],
    stack: ['13.56 MHz NFC', 'Planar Spiral Coil', 'LC Matching', '2-Layer PCB', 'NDEF'],
    links: [],
    photos: [
      {
        src: '/images/pcb-nfc-card-front.webp',
        width: 1080,
        height: 1440,
        alt: t('Front side of custom matte-soldermask NFC circuit boards silk-screened with The University of Manchester campus road map and building outlines', '自研哑光阻焊 NFC 电路板正面，丝印曼彻斯特大学校园路网与建筑轮廓'),
        caption: t('Front side of the custom NFC PCB featuring vectorised University of Manchester campus road and building silkscreen.', '自研曼大校园路网与建筑轮廓矢量丝印 NFC 电路板正面。'),
        focus: 'upper',
      },
      {
        src: '/images/pcb-nfc-card-back.webp',
        width: 1080,
        height: 1440,
        alt: t('Back side of the custom NFC circuit boards showing the 13.56 MHz planar spiral inductive coils, NFC tag IC pads and 5 cm millimetre ruler scale', '自研 NFC 电路板背面，展示 13.56 MHz 平面螺旋感应线圈、NFC 标签芯片焊盘与 5 cm 刻度标尺'),
        caption: t('Back side showing the 13.56 MHz planar spiral antenna coil, NFC tag IC footprint and 5 cm ruler scale.', '背面 13.56 MHz 平面螺旋感应天线线圈、NFC 芯片焊盘与 5 cm 刻度标尺。'),
      },
    ],
    game: { title: t('13.56 MHz LC tuning', '13.56 MHz 谐振调谐'), goal: t('Adjust coil turns and trim capacitance to lock the planar NFC antenna onto 13.56 MHz.', '调节线圈匝数与匹配电容，使平面 NFC 天线锁定 13.56 MHz 谐振频率。') },
    caption: t('13.56 MHz planar spiral coil, campus-map vector silkscreen and passive NDEF read/write', '13.56 MHz 平面螺旋线圈、校园路网矢量丝印与无源 NDEF 读写'),
    labels: ['13.56 MHz LC', t('Campus silkscreen', '校园路网丝印'), t('Passive NDEF', '无源近场读写')],
  },
  {
    id: 'software-tools-2026', title: t('CSF Pilot and research tools', 'CSF Pilot 与科研工具'),
    context: t('Desktop software for HPC, literature and figures', '桌面软件：集群作业、文献、论文图'), date: t('Jul. 2026 – present', '2026.07—至今'),
    blurb: t("CSF Pilot is a desktop client (PySide6) for the University of Manchester CSF3 HPC cluster. It keeps one MFA-authenticated SSH session, multiplexes file transfer, Slurm job control, an editor, a terminal and usage analytics over it, and exposes the session to AI agents through an MCP server.", "CSF Pilot 是曼彻斯特大学 CSF3 高性能计算集群的桌面客户端（PySide6）。它维持一条经多因素认证的 SSH 会话，在其上复用文件传输、Slurm 作业管理、编辑器、终端和用量分析，并通过 MCP 服务把这条会话开放给 AI 智能体。"),
    steps: [
      [t("Session", "会话"), t("One paramiko transport, authenticated once through keyboard-interactive MFA, carries SFTP, Slurm exec channels and an interactive PTY. Channel concurrency stays below the server’s per-connection session limit under an ordered lock hierarchy.", "一条 paramiko 传输层只做一次键盘交互式多因素认证，其上同时承载 SFTP、Slurm 命令通道与交互式 PTY；通道并发控制在服务器单连接会话上限以内，并按固定次序加锁以避免死锁。")],
      [t("Agent access", "智能体接入"), t("An MCP server exposes cluster operations to AI agents such as Claude Code. A loopback bridge lets them reuse the GUI’s authenticated session; requests and responses carry mutual HMAC signatures, so a process without the token can neither call the bridge nor impersonate it.", "MCP 服务把集群操作开放给 Claude Code 等 AI 智能体；回环桥接让它们复用图形界面已认证的会话，请求与响应双向 HMAC 签名，拿不到令牌的进程既无法调用桥接，也无法冒充它。")],
      [t("Job lifecycle", "作业生命周期"), t("squeue is polled with back-off and outage detection. A per-user job ledger reconciles jobs that leave the queue through one batched sacct query, so the true final state, the notification and the result download survive laptop sleep.", "以带退避与故障检测的方式轮询 squeue；按用户维护的作业台账在作业离开队列后，以一次批量 sacct 查询对账，电脑中途休眠也能取回真实终态、发出通知并下载结果。")],
    ],
    facts: [
      t("The built-in assistant’s only route to the shell is a parser, not a filter: it rejects chaining, redirection, substitution and globs, allowlists programs and options, and rebuilds the command from validated tokens.", "内置助手触达 shell 的唯一途径是解析器而非过滤器：拒绝命令串联、重定向、命令替换与通配符，对程序和参数做白名单，再由校验过的词元重建命令。"),
      t("Remote processes are stopped with TERM then KILL, because closing an SSH channel does not terminate the remote command.", "远端进程先发 TERM、再发 KILL，因为关闭 SSH 通道并不会终止远端命令。"),
      t("Paper Radar ranks arXiv, OpenAlex and Semantic Scholar candidates against a Zotero library with two separate, inspectable scores; FigForge renders CSV and MATLAB data to publication vector figures from a reproducible JSON spec.", "Paper Radar 以 Zotero 文库为参照，对 arXiv、OpenAlex、Semantic Scholar 候选论文给出两项独立、可解释的评分；FigForge 从可复现的 JSON 图形规格出发，把 CSV 与 MATLAB 数据渲染为论文矢量图。"),
    ],
    stack: ['PySide6', 'paramiko', 'Slurm', 'MCP', 'pytest'], links: [],
    game: { title: t('Cluster scheduling', '集群作业调度'), goal: t('Schedule incoming Slurm jobs onto the nodes before the queue overflows.', '在队列溢出前，将新到的 Slurm 作业排上节点。') },
    caption: t('CSF Pilot: one MFA session, agent access over MCP, job lifecycle', 'CSF Pilot：单次认证的会话、MCP 智能体接入、作业生命周期'),
    labels: [t('Session', '会话'), t('Agent access', '智能体接入'), t('Job lifecycle', '作业生命周期')],
  },
  {
    id: 'local-workbenches', title: t('Teaching workbenches', '教学工作台'),
    context: t('Local-first browser apps for tutoring and student support', '家教与学生服务用的本地浏览器应用'), date: t('Sept. 2026 – present', '2026.09—至今'),
    blurb: t("A local-first, single-file web application that runs a tutoring practice end to end: students, scheduling, lesson preparation, homework, feedback, credit-hour packages and pay reconciliation. The system of record is one JSON file in a user-chosen folder, accessed through the File System Access API.", "本地优先的单文件 Web 应用，覆盖家教业务全流程：学生、排课、备课、作业、课后反馈、课时包与工资对账。权威数据是用户所选文件夹中的一个 JSON 文件，经 File System Access API 读写。"),
    steps: [
      [t("Persistence", "持久化"), t("Every save writes the JSON record atomically after keeping a timestamped backup; the browser cache is treated as a snapshot, never as the source of truth.", "每次保存先留时间戳备份，再以原子方式写入 JSON；浏览器缓存只作快照，不作为权威数据。")],
      [t("Concurrency", "并发"), t("Concurrent tabs are detected even without storage events, so a stale tab cannot overwrite a newer save. A diff view lists changed, added and removed rows, and both versions are pinned as backups before one is adopted.", "即使没有 storage 事件也能识别多标签页并发，过期页面无法覆盖较新的保存；差异视图列出改动、新增与删除的行，采用某一版本前两份均固定备份。")],
      [t("Outputs", "输出"), t("Lessons export as ICS with time-zone-aware deadlines, feedback exports to Markdown and print-ready PDF, and pay is reconciled only from verified taught sessions.", "课表导出为 ICS 并正确处理时区，反馈导出为 Markdown 与可打印 PDF，工资仅依据已核实的授课记录对账。")],
    ],
    facts: [
      t("A corrupt cache is preserved verbatim and never adopted; data written by a newer schema opens read-only so unknown fields survive.", "损坏的缓存原样保留、不被采用；新版本数据结构写入的数据以只读方式打开，未知字段不会丢失。"),
      t("A sister workbench supports a student-services role: SOP checklists, calendar, fees and hours, and formal reports that export only once their evidence is verified.", "同类工作台另用于学生服务工作：SOP 清单、日程、费用与课时，正式报告须在证据核验后方可导出。"),
    ],
    stack: ['HTML', 'JavaScript', 'File System Access API', 'ICS', 'node:test'], links: [],
    game: { title: t('Weekly timetable', '一周排课'), goal: t('Schedule every lesson within the constraints, then export the calendar.', '在约束内排入全部课程，再导出日历。') },
    caption: t('Record, resolve conflicts, export', '记录、防冲突、导出'), labels: ['ICS', 'Markdown', 'PDF', t('backups', '备份')],
  },
  ];
}
