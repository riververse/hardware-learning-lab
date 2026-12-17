# RIVER 硬件学习实验室

[进入独立网站](https://riververse.github.io/hardware-learning-lab/) · [从第一个实验开始](https://riververse.github.io/hardware-learning-lab/#divider)

从一条有细纹的传感器电压曲线开始，逐级预测元件如何改变信号。这里有八章互动教程和九项专项实验。无需外接仪器，所有波形都由浏览器本地计算。

第一次打开时，可以在第三个测点点「频谱」，看 100 Hz 的慢轮廓和 2 kHz 的细纹怎样被分别削弱。波形下方会解释峰值、频谱和读数。继续向下会看到两种频率的计算过程、Python 代码和预期输出。

八章与九项实验共用一节谐波课，合计 16 组独立算例。每组提供两个条件，可以直接在页面上比较。代码框只展示示例，使用单独的固定参数。若要自行复算，复制到 Python 3 即可，不用安装额外的库。

每组算例都配有本地计算的动态图解。可以点「回放」，也可以直接横拖波形或使用下方滑杆。系统启用减少动态效果时，「步进」每次推进图示全程的 5%。以[采样实验](https://riververse.github.io/hardware-learning-lab/#sampling)为例，先让两根指针动起来，再看它们抵达白点时的读数，便能看出同样的采样记录为何可能来自不同的转动方向。回放时间经过放慢，所有图解均为教学模拟。

## 先做一次测量

1. 从[六级信号链](https://riververse.github.io/hardware-learning-lab/#chain)的“电容滤波”开始。拖动波形上的时间游标，同时读出本级输入和输出。键盘可用方向键微调，按住 Shift 跨十格。切到 ADC 或单片机时，游标会对齐最近的采样点。
2. 断开再接入 RC 低通。换到频谱看 100 Hz 信号与 2 kHz 干扰的峰值，比较它们的变化比例。把橙色探头拖到另一个焊盘，或点“逐级演示”，看干扰如何传到下一级。
   回到测点 03，换成 100 nF 电容，记下截止频率。点击“用 100 nF 做 RC 实验”可带入这组电阻、电容，单独检查 2 kHz 分量。在此测点点“下一章”也能带着这组参数去了解电容。
3. 进入[分压实验](https://riververse.github.io/hardware-learning-lab/#divider)，断开负载，点“设为对照”。再接入负载，比较节点电压。九项实验都能分别保留一组对照，在本页内切换课程仍然有效。刷新网页会清除临时对照，长期保存请用“记录这次实验”。
4. 从[学习路线](https://riververse.github.io/hardware-learning-lab/#path)继续最早还没答对的专项自测。左上角 RIVER 和页底的“返回江河奔涌”都会回到[总首页](https://riververse.github.io/signal-learning-lab/start/)。

## 编码器匀速，为什么冒出一条 20 Hz 谱线？

[打开模拟通道排查](https://riververse.github.io/hardware-learning-lab/#chain/ripple)。以 1,200 转/分、每圈五个电周期的通道为例，先分清转频 20 Hz 和信号频率 100 Hz。

1. 保持原始干扰为 2 kHz。把每秒采样点数从 1,980 改到 1,940 再改到 8,000，谱线由 20 Hz 变为 60 Hz，随后回到 2 kHz。转速一直未变。
2. 让干扰从信号源进入。把 33 nF 换成 100 nF，在同一输入下，采样端干扰峰值由 24.14 mV 降到 8.05 mV，100 Hz 相移从 −18.1° 变成 −44.8°。
3. 将干扰改为直接耦合到采样端。切换电容，看干扰与主信号怎样变化，再展开页面中的实测核对方法。

本练习只计算电压和理想采样点，图中连线用于读点。实际测速还涉及双通道匹配与角度解算。电容和源端干扰与下方实验台共用，诊断练习的采样率独立设置。可在此目录运行 `node test-ripple-lab.cjs` 回归数值。

## 八章教程

1. [传感器到单片机](https://riververse.github.io/hardware-learning-lab/#chain)　逐级检查分压、滤波、放大、采样和滑动平均。
2. [十种元器件](https://riververse.github.io/hardware-learning-lab/#components)　从输入输出波形认识元件的作用。
3. [电阻、电容与电感](https://riververse.github.io/hardware-learning-lab/#basics)　改变数值和变化速率，理解三条元件方程。
4. [RC 充放电与滤波](https://riververse.github.io/hardware-learning-lab/#rc)　用 15.8 kΩ、10 nF 和 100 nF 做三组对照实验。拖动时间游标读出电压和电流。
5. [时域、频域与谐波](https://riververse.github.io/hardware-learning-lab/#harmonics)　调节各次谐波，观察方波边沿与低通的关系。
6. [读学习板原理图](https://riververse.github.io/hardware-learning-lab/#board)　按位号分析七处电容，预测拆掉或改值的影响。元件参数来自电路设计草案，尚未经过实板验证。
7. [九阶段学习路线](https://riververse.github.io/hardware-learning-lab/#path)　按能力选择专项实验和自测。
8. [第一道电路练习](https://riververse.github.io/hardware-learning-lab/#problem)　先做四个预测，再从充电曲线推到传递函数和元件选型。

## 用三分钟合成一个方波

1. 打开[时域与频域](https://riververse.github.io/hardware-learning-lab/#harmonics)。保持基波为 1 kHz，点下方频谱里的第一根柱子。此时仅有基波，波形为正弦。
2. 依次点 3、5、7、9 kHz。留意波顶与边沿怎样变化，再比较波形周期。
3. 打开 RC 低通，把截止频率调到 1 kHz。基波幅度保留约 70.7%，九次谐波只剩原来的约 11%。在时域图中找到变缓的边沿。
4. 点击“记录这次实验”，写下预测和观察。关闭低通，再从实验记录还原之前的参数。记录可以导出成文本。

## 九项专项实验

| 实验 | 动手做 | 练习判断 |
| --- | --- | --- |
| 01 电阻分压与负载 | 并入第三个电阻 | 电流怎么分流，为什么节点电压下降 |
| 02 储能与时间常数 | 改变电阻，对比电容电压和电感电流 | 何时到达最终变化量的 63.2% |
| 03 时域与频域 | 叠加奇次谐波，切换低通 | 方波的边沿和频谱有什么关系 |
| 04 阻抗与交流分压 | 交换测点和储能元件 | 幅度、相位和高低通如何变化 |
| 05 无源滤波与谐振 | 切换 RC、RL、LC、RLC | 谐振与截止频率有何区别 |
| 06 运放与负反馈 | 调增益、源内阻和负载 | 为什么波峰削平，什么时候需要跟随器 |
| 07 波特图与二阶低通 | 调节固有频率和品质因数 | 根据增益和相位选元件参数 |
| 08 采样、保持与混叠 | 改变输入频率、采样率和位数 | 7 kHz 为什么可能看起来像 1 kHz |
| 09 回流、噪声与去耦 | 改变边沿、回路和去耦电容 | 怎样区分电阻压降、感应尖峰与振铃 |

图表支持横向滑动读数。键盘聚焦图表后可用左右方向键移动光标，频谱区可用方向键选择项数。每节课地址都能单独收藏。

## 本地运行和验证

独立静态网站，无需安装依赖或启动其他站点。下载本仓库，解压后双击 `index.html`。也可将仓库根目录放在任意静态文件服务器下。安装 Node.js 后，分别运行 `node test-circuit-lab.cjs`、`node test-first-problem.cjs`，核对实验模型和练习题。

- `course.js` 和 `course.css` 组织课程、六级信号链、分量合成和学习路线。
- `component-book.js`、`rc-bench.js`、`first-problem.js` 及同名样式分别实现元件和看图教学、双通道 RC 实验、阶跃预测及推导。
- `circuit-models.js` 包含参数、解析公式及供电瞬态数值计算。
- `circuit-plots.js` 绘制波形、频谱和波特图，处理读数。
- `circuit-diagrams.js` 根据当前电路配置绘制原理图。
- `circuit-lessons.js` 存放讲义和自测题。
- `circuit-lab.js` 和 `circuit-lab.css` 管理交互、记录和布局。

进度与实验记录只保存在当前浏览器的本地存储中。线上、离线文件与本地预览使用不同存储环境。清除数据或更换设备前可先导出文本。图表来自简化电路的数学模型，元件容差、带宽、寄生参数等实际影响仅在相应实验明确说明时计入。

## 进一步探索

[PhET 的傅里叶互动实验](https://phet.colorado.edu/en/simulations/fourier-making-waves)可继续探索谐波和合成波的对应关系。[All About Circuits 的低通滤波章节](https://www.allaboutcircuits.com/textbook/alternating-current/chpt-8/low-pass-filters/)可对照 RC、RL 电路和频响，继续分析负载影响。[ADI 的滤波器设计示例](https://www.analog.com/en/resources/analog-dialogue/studentzone/studentzone-october-2017.html)展示了如何从指标过渡到真实器件的选择。

## 江河奔涌首页的最近更新

在本站发布或修订实验时同步更新 `updates.json`。每条记录的 `id` 使用本站已有的锚点，省略 #，`date` 用实际发布日期，`title` 写成读者能试的操作，`keywords` 用于首页搜索。同一个入口保留最新一条。总首页按日期取前三条，读取失败时仍可使用原有入口。
