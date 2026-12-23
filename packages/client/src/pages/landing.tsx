import { QRCode } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { PRODUCT_NAME } from '../brand';
import './landing.css';

type FocusReturn = 'header' | 'start' | 'bottom';
type Point = [string, string];

// 项目用 hash 路由，页内锚点 href="#create" 会被当成路由，所以导航用按钮滚动
const SECTIONS = [['lp-create', '创建'], ['lp-publish', '发布'], ['lp-stats', '统计']] as const;
const scrollToSection = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

// 发布段演示用的二维码，内容是作者个人网站
const DEMO_QR_URL = 'https://codexu-studio.com/';

function Points({ items }: { items: Point[] }) {
  return <ul className="pts">
    {items.map(([title, text]) => <li key={title}><div><b>{title}</b><span> · {text}</span></div></li>)}
  </ul>;
}

type SectionTextProps = { id: string; num: string; title: ReactNode; text: string; points: Point[] };
function SectionText({ id, num, title, text, points }: SectionTextProps) {
  return <div className="txt">
    <span className="num">{num}</span>
    <h2 id={id}>{title}</h2>
    <p>{text}</p>
    <Points items={points} />
  </div>;
}

function WindowBar({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="bar">
    <span className="dots" aria-hidden="true"><i /><i /><i /></span>
    <b>{title}</b>
    {children}
  </div>;
}

function Option({ label, on, square, value }: { label: string; on?: boolean; square?: boolean; value?: string }) {
  return <div className={`opt${on ? ' on' : ''}${square ? ' sq' : ''}`}><i />{label}{value && <em>{value}</em>}</div>;
}
function Blob({ style }: { style: CSSProperties }) {
  return <i className="blob" style={style} aria-hidden="true" />;
}

export default function Landing() {
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const focusReturn = (location.state as { focusReturn?: string } | null)?.focusReturn;
    if (!focusReturn) return;
    document.querySelector<HTMLElement>(`[data-login-trigger="${focusReturn}"]`)?.focus();
  }, [location.state]);
  const openLogin = (focusReturn: FocusReturn) =>
    navigate('/login_or_register', { state: { returnTo: '/questionnaires', focusReturn } });
  const loginProps = (focusReturn: FocusReturn) =>
    ({ type: 'button' as const, 'data-login-trigger': focusReturn, onClick: () => openLogin(focusReturn) });

  return <main className="lp">
    <section className="stage" aria-labelledby="landing-title">
      <header className="nav">
        <span className="brand"><i aria-hidden="true" />{PRODUCT_NAME}</span>
        <ul aria-label="页面导航">
          {SECTIONS.map(([id, label]) => <li key={id}><button type="button" onClick={() => scrollToSection(id)}>{label}</button></li>)}
        </ul>
        <button className="login" {...loginProps('header')}>登录</button>
      </header>
      <div className="decor" aria-hidden="true">
        <i className="blob b1" /><i className="blob b2" /><i className="blob b3" />
        <i className="d3 ring" /><i className="d3 tick" />
        <div className="bars"><i /><i /><i /><i /></div>
      </div>
      <div className="copy">
        <span className="eyebrow">问卷搭建 · 发布 · 统计</span>
        <h1 id="landing-title">问一个好问题，<br /><em>听见真实的回答</em>。</h1>
        <p className="sub">可视化编辑题目与答题分支，用 AI 一句话起稿；一个链接或二维码发出去，回答自动汇成题目统计和结果统计，随时导出。</p>
        <div className="actions">
          <button className="btn primary" {...loginProps('start')}>开始使用</button>
          <button type="button" className="btn" onClick={() => scrollToSection('lp-create')}>看看能做什么</button>
        </div>
      </div>
      <div className="deck" aria-label="问卷题目示例">
        <div className="qcard c1">
          <small>第 3 题 · 填空</small><h3>还有什么想告诉我们？</h3>
          <div className="opt">写下你的建议…</div>
        </div>
        <div className="qcard c2">
          <small>第 2 题 · 多选</small><h3>你主要用问卷做什么？</h3>
          <Option label="收集用户反馈" /><Option label="活动报名" on />
        </div>
        <div className="qcard c3">
          <small>第 1 题 · 单选 · 示例</small><h3>你多久做一次问卷调查？</h3>
          <Option label="每周" value="31%" /><Option label="每月" value="52%" on /><Option label="很少" value="17%" />
        </div>
      </div>
    </section>

    <section className="sec" id="lp-create" aria-labelledby="lp-create-title">
      <div className="in">
        <SectionText id="lp-create-title" num="01 · 创建" title={<>拖一拖，<em>一份问卷就成形</em></>}
          text="左边挑题型，中间直接改题目和选项，右边调规则。想偷懒就先让 AI 起稿，再一题一题改成你的。"
          points={[['单选、多选、填空、下拉', '常用题型拖进来就能用'], ['AI 一句话起稿', '说清楚想问什么，先给你一版题目'], ['答题分支', '按回答把人带到不同的题']]} />
        <div className="vis" aria-label="编辑器示例">
          <Blob style={{ left: '10%', top: '10%', width: 320, height: 320, background: '#4096ff', opacity: .35 }} />
          <div className="pnl">
            <WindowBar title="编辑问卷"><span className="tag" style={{ marginLeft: 'auto' }}>草稿</span></WindowBar>
            <div className="ed">
              <div className="side"><small>题型</small><span>单选题</span><span>多选题</span><span>填空题</span><span>下拉题</span></div>
              <div className="cv">
                <div className="q">
                  <small>第 1 题 · 单选</small><h4>这次活动，你最喜欢哪个环节？</h4>
                  <Option label="主题分享" /><Option label="动手工作坊" on /><Option label="自由交流" />
                </div>
                <div className="q2"><span className="q2-num">第 2 题 · 填空</span>有什么想让我们改进的？</div>
              </div>
            </div>
          </div>
          <div className="float ai">
            <span className="tag">AI 起稿</span>
            <p>“帮我做一份线下活动的满意度回访，8 题左右”</p>
            <div className="row"><span className="hint">已生成 8 道题</span><span className="btn3">应用到问卷</span></div>
          </div>
          <div className="float br">
            <span className="tag warm">分支</span>
            <p>选「自由交流」的人，跳到 <em>第 5 题</em></p>
          </div>
        </div>
      </div>
    </section>

    <section className="sec alt flip" id="lp-publish" aria-labelledby="lp-publish-title">
      <div className="in">
        <SectionText id="lp-publish-title" num="02 · 发布" title={<>一个链接，<em>手机电脑都能答</em></>}
          text="发布后拿到链接和二维码，发群里、贴海报、嵌进网页都行。什么时候开始收、什么时候停，提前定好。"
          points={[['链接和二维码', '发布即生成，复制就能用'], ['收集时间', '不限时，或指定开始和结束'], ['随时暂停', '暂停后再恢复，已收的答卷都在']]} />
        <div className="vis" aria-label="发布结果示例">
          <Blob style={{ right: '6%', top: '4%', width: 300, height: 300, background: '#36cfff', opacity: .4 }} />
          <div className="pnl">
            <WindowBar title="发布问卷"><span className="tag ok" style={{ marginLeft: 'auto' }}>● 收集中</span></WindowBar>
            <div className="pub">
              <div>
                <span className="tag">线下活动回访</span><h4>活动满意度回访</h4>
                <div className="lnk"><code>{DEMO_QR_URL}</code><span className="btn3">复制链接</span></div>
                <dl className="kv">
                  <dt>收集时间</dt><dd>12-05 09:00 至 12-12 18:00</dd>
                  <dt>填写方式</dt><dd>一页一题</dd>
                </dl>
              </div>
              <div className="qrw">
                <div className="qr"><QRCode value={DEMO_QR_URL} type="svg" size={148} color="#0958d9" bgColor="#ffffff" bordered={false} errorLevel="M" /></div>
                <div className="qrcap">扫码填写</div>
              </div>
            </div>
          </div>
          <div className="float fill" aria-label="答题页示例">
            <div className="prog"><i style={{ width: '25%' }} /></div>
            <small>第 1 / 4 题 · 单选</small><h5>你最喜欢哪个环节？</h5>
            <Option label="主题分享" /><Option label="动手工作坊" on /><Option label="自由交流" />
            <div className="go"><span className="btn3">下一题</span></div>
          </div>
        </div>
      </div>
    </section>

    <section className="sec" id="lp-stats" aria-labelledby="lp-stats-title">
      <div className="in">
        <SectionText id="lp-stats-title" num="03 · 统计" title={<>回答一到，<em>图表就画好了</em></>}
          text="每道题有多少人答、各选项占多少，打开就能看。想看某一类人怎么答，加个筛选条件；原始数据随时导出。"
          points={[['题目统计', '人数、比例、饼图和柱状图'], ['结果统计', '按你设的规则给答卷归类'], ['导出 Excel', '整份答卷明细带走再分析']]} />
        <div className="vis" aria-label="统计页示例">
          <Blob style={{ left: '16%', bottom: 0, width: 300, height: 300, background: '#4096ff', opacity: .3 }} />
          <Blob style={{ right: 0, top: '10%', width: 220, height: 220, background: '#ff8a5b', opacity: .18 }} />
          <div className="pnl">
            <WindowBar title="问卷统计" />
            <div className="st">
              <div className="tabs"><span className="on">题目统计</span><span>结果统计</span><span>提交明细</span></div>
              <h4>你最喜欢哪个环节？</h4><div className="cap">单选题 · 示例数据</div>
              <div className="hb">
                <div><span>主题分享</span><s style={{ width: '58%' }} /><em>29%</em></div>
                <div><span>动手工作坊</span><s className="c2" style={{ width: '100%' }} /><em>50%</em></div>
                <div><span>自由交流</span><s className="c3" style={{ width: '42%' }} /><em>21%</em></div>
              </div>
            </div>
          </div>
          <div className="float flt"><span className="tag">筛选</span><p>只看第 3 题选了「下次还来」的人</p></div>
          <div className="float exp">
            <span className="fi">XLS</span>
            <div><b>活动满意度回访-数据统计.xlsx</b><span>导出全部答卷</span></div>
          </div>
        </div>
      </div>
    </section>

    <section className="cta" aria-labelledby="lp-cta-title">
      <i className="ring2 a" aria-hidden="true" /><i className="ring2 b" aria-hidden="true" />
      <h2 id="lp-cta-title">先做一份问卷试试</h2>
      <p>注册后就能创建，不用装任何东西。</p>
      <button className="btn" {...loginProps('bottom')}>创建第一份问卷</button>
    </section>
    <footer className="foot">{PRODUCT_NAME} · 创建、发布、统计</footer>
  </main>;
}
