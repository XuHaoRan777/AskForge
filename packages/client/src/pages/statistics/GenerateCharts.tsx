import { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import 'echarts/theme/v5.js';

interface GenerateChartsProps {
    data: { name: string; value: number }[];
    itemTitle: string;
}

export default function GenerateCharts({ data, itemTitle }: GenerateChartsProps) {
    const pieRef = useRef<HTMLDivElement>(null);
    const barRef = useRef<HTMLDivElement>(null);
    const nonZeroItems = data.filter(item => item.value > 0);
    const hasSingleActiveOption = nonZeroItems.length === 1;
    const activeOption = nonZeroItems[0];
    const responseCount = data.reduce((total, item) => total + item.value, 0);

    useEffect(() => {
        if (!barRef.current) return;
        const rootStyle = getComputedStyle(document.documentElement);
        const palette = [
            '--lc-primary', '--lc-accent', '--lc-status-open-text', '--lc-status-wait-text', '--lc-primary-hover',
        ].map(token => rootStyle.getPropertyValue(token).trim());
        const ink = rootStyle.getPropertyValue('--lc-ink').trim();
        const muted = rootStyle.getPropertyValue('--lc-muted').trim();
        const line = rootStyle.getPropertyValue('--lc-line').trim();
        const selection = rootStyle.getPropertyValue('--lc-selection').trim();
        const pie = pieRef.current ? echarts.init(pieRef.current, 'v5') : null;
        const bar = echarts.init(barRef.current, 'v5');
        // 保留传入选项顺序，不原地修改父组件数据。
        const sorted = [...data].sort((a, b) => b.value - a.value);
        if (pie) pie.setOption({
            color: palette,
            textStyle: { color: ink },
            tooltip: { trigger: 'item', renderMode: 'richText', formatter: '{b}: {c} 人' },
            legend: { type: 'scroll', bottom: 0 },
            series: [{ type: 'pie', radius: '50%', data, label: { show: false },
                emphasis: { label: { show: true, formatter: '{b}: {c} 人' } } }],
        });
        bar.setOption({
            color: palette,
            textStyle: { color: ink },
            tooltip: { trigger: 'axis', renderMode: 'richText', axisPointer: { type: 'shadow' } },
            grid: { left: 100, right: 60, top: 20, bottom: 30 },
            xAxis: { type: 'value', minInterval: 1, axisLabel: { color: muted }, splitLine: { lineStyle: { color: line } } },
            yAxis: { type: 'category', inverse: true, data: sorted.map(item => item.name),
                axisLabel: { width: 80, overflow: 'truncate', color: muted } },
            series: [{ name: '选择次数', type: 'bar', data: sorted.map(item => item.value),
                label: { show: true, position: 'right' } }],
            dataZoom: sorted.length > 5 ? [{ type: 'slider', yAxisIndex: 0, filterMode: 'none',
                start: 0, end: Math.min(100, 5 / sorted.length * 100),
                borderColor: line, fillerColor: selection, handleStyle: { color: palette[0] }, textStyle: { color: muted } }] : [],
        });
        const resize = () => { pie?.resize(); bar.resize(); };
        const observer = new ResizeObserver(resize);
        if (pieRef.current) observer.observe(pieRef.current);
        observer.observe(barRef.current);
        return () => { observer.disconnect(); pie?.dispose(); bar.dispose(); };
    }, [data, itemTitle, hasSingleActiveOption]);

    return <div className="statistics-charts" aria-label={`${itemTitle}选择次数统计`}>
        {hasSingleActiveOption && activeOption ? <div key="single-option-summary" className="statistics-chart-summary" role="img" aria-label={`${activeOption.name}，${responseCount} 份有效回答，100%`}>
            <span>回答集中在</span>
            <strong>{activeOption.name}</strong>
            <small>{responseCount} 份有效回答 · 100%</small>
        </div> : <div key="pie-chart" ref={pieRef} className="statistics-chart" />}
        <div ref={barRef} className="statistics-chart" />
        <ul className="sr-only">{data.map((item, index) => <li key={index}>{item.name}：{item.value} 次</li>)}</ul>
    </div>;
}
