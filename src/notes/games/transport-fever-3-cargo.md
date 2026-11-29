---
title: 《狂热运输 3》货运攻略与工厂配方图
icon: gamepad
date: 2026-11-29
category:
  - 游戏随笔
tag:
  - 狂热运输 3
  - 生产链
description: 查原版自由模式的城市货物需求、前中后期运输方式和集散站用法，附全产业配方图。
containerClass: tf3-recipe-page
toc: false
breadcrumb: false
pageInfo: false
contributors: false
editLink: false
lastUpdated: false
comment: false
footer: false
---

<script setup>
import CargoChart from "./assets/cargo-chart.vue";
</script>

# 《狂热运输 3》货运攻略与工厂配方图

原版自由模式里，**一座城市最多同时需要 6 种货**。开线前先点城市看供给面板，再从它缺的货倒查工厂和原料。[跳到工厂配方总图](#工厂配方总图)

## 一座城市需要几种货

| 城市等级 | 商业区 | 工业区 | 总需求种类 |
| --- | ---: | ---: | ---: |
| 1–4 | 1 | 1 | 2 |
| 5–6 | 2 | 1 | 3 |
| 7–8 | 2 | 2 | 4 |
| 9–10 | 3 | 2 | 5 |
| 11 级起 | 3 | 3 | **6** |

图最右侧的 15 种货是原版各经济区合计的候选清单。具体货名和年度需求量看这座城的供给面板，建站时再确认覆盖到对应的商业或工业建筑。[官方城市需求手册](https://wiki.transportfever3.com/doku.php?id=gamemanual:simulation:towns) · [官方车站覆盖说明](https://wiki.transportfever3.com/doku.php?id=gamemanual:infrastructure:stationsdepots)

## 前中后期怎么运

| 阶段 | 推荐运法 | 什么时候建集散站 |
| --- | --- | --- |
| **前期 · 单城起步** | 用少量卡车跑短线。城里要鱼或蔬菜，就从渔场或农场直送商业区，优先利用产地自带装货点。 | 起步可直送，先用供给面板确认货送到了。 |
| **中期 · 运量稳定上来** | 短途用卡车。运量稳定、距离较长的煤炭、矿石或原油可用专列，沿河沿海且两端好建港时可用船。单个大货主有足够运量，可以继续点到点直达。 | 多条短线确实能共享同一段长途路线时，再在铁路货站或码头旁设一个共用仓库。 |
| **后期 · 多城供货** | 让铁路或船跑大宗干线，城郊卸货后由卡车送到各城收货街区。大货量的厂对厂专线可继续直达。 | 多城货物一起进枢纽，再按城市分支配送。下游收货少、绕路多的线保留直送。 |

这三个阶段按运量和线路密度判断。产地装货点排队时先查看装卸速度和站台，短驳满载且积货持续增加时再补运力或升级干线。[官方开局建议](https://wiki.transportfever3.com/doku.php?id=gamemanual:gettingstarted:tipstricks) · [官方货运与装卸说明](https://www.transportfever3.com/news/dev-blog-episode-2-industries-and-cargo-2/)

## 集散站怎么接

以两座城市都要木板为例，**锯木厂 → 货运列车 → 城郊仓库 → 两条卡车线分别送两城工业区**。仓库要同时在火车站和卡车站的覆盖内。干线在锯木厂站装木板，两条支线在仓库站设定装木板，末端站覆盖各城的收货建筑。[官方仓库手册](https://wiki.transportfever3.com/doku.php?id=gamemanual:infrastructure:warehouses) · [官方线路装货设置](https://wiki.transportfever3.com/doku.php?id=gamemanual:management:linesvehicles)

小批量混运可先用通用仓。高频货可用专用模块加快装卸，专用模块还会暂停库内货物的交付计时，每个模块同一时间只存一种货。仓库持续积货时先检查下游发车频率和城市需求，仓库见底且支线常空车时再查上游供货。[官方仓库手册](https://wiki.transportfever3.com/doku.php?id=gamemanual:infrastructure:warehouses)

## 工厂配方总图

每座加工厂左侧标**每批投入**，右侧标**每批产出**。渔场的「每批 1–12 件」是随经营地块变化的基础产量范围，原料流带按上限绘宽。

<CargoChart />
