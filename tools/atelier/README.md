# 舞台人偶和第一人称右手

运行程序只需要检出的 `game/figure-data.js` 和 `game/grip-data.js`。本目录包含 Blender 5.3 的建模与导出脚本。人物采用原创无脸人偶，手臂数据来源见 [第三方说明](../../THIRD_PARTY_NOTICES.md)。

## 调整握姿

从仓库根目录运行以下命令。若 Blender 未加入 PATH，请换成它的完整路径。

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/atelier/spectator-grip.py
npm run test:walk
```

[spectator-grip.py](spectator-grip.py) 使用通用手臂网格生成连续的右手，细分后计算遮挡和指甲区域。输出到 `game/grip-data.js`。握把中心是原点，单位为毫米，Y 轴沿灯管，正 Z 轴朝向观看者。

[baobao-sword.js](../../game/baobao-sword.js) 控制银色双翼、透光件、圆头灯管和尾坠。当前总长约 388 mm，握把半径 16.6 mm，均为按照片估算的值。修改握把时同步更新脚本中的 `radius` 与运行时的 `handleRadius`，重新导出握姿，检查指尖是否穿过握把。

[walk-light.js](../../game/walk-light.js) 控制挥动、步伐和区域灯色。[spectator-hand.js](../../game/spectator-hand.js) 读取手部数据并创建袖口。F5 进入漫步，Shift + L 挥灯。测试至少包含宽屏、窄屏、抬手、垂手和熄灯。

## 重建舞台人物

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/atelier/model.py
node tools/test-figure.mjs
```

运行将覆盖 `tools/atelier/stage-form.blend` 和 `game/figure-data.js`。在 Blender 中的手动改动请另存，并把需要保留的修改同步到 Python 源文件。生成的 Blender 工程无需提交。

| 部分 | 源文件 |
| --- | --- |
| 网格、发束、手臂、遮挡 | `form.py`、`portrait.py`、`anatomy.py`、`contact.py` |
| 衣装、银甲、配饰 | `tailoring.py`、`silver.py`、`accessories.py`、`concert.py` |
| 舞者、护卫与巡行台 | `company.py`、`guard.py`、`procession.py` |
| 乐队、动物偶和石座 | `band.py`、`puppets.py`、`saddle.py` |

人偶的装配和动作还会随时间实时计算。参考 [服装组合](../../game/wardrobe.js)、[演员动作](../../game/diamond-standin.js) 和 [巡行台](../../game/athena-rig.js)。
