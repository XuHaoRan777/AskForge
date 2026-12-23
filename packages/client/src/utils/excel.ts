import ExcelJs from 'exceljs';
import JSZip from 'jszip';

interface ExportColumn {
    title: string;
    dataIndex: string;
}

// Excel 的工作表名与下载文件名分别有不同的保留字符限制。
function printableTitle(title: string) {
    return Array.from(title, character => character.charCodeAt(0) < 32 ? '_' : character).join('');
}

function sheetName(title: string) {
    return printableTitle(title).replace(/[\\/*?:[\]]/g, '_').slice(0, 31).replace(/^'+|'+$/g, '') || '问卷统计';
}

function fileTitle(title: string) {
    return printableTitle(title).replace(/[<>:"/\\|?*]/g, '_').replace(/[. ]+$/g, '') || '问卷';
}

export async function jsonToExcel({ columns, dataSources, title, isWriteFile = true }: {
    columns: ExportColumn[];
    dataSources: Record<string, string | number>[];
    title: string;
    isWriteFile?: boolean;
}) {
    const workbook = new ExcelJs.Workbook();
    const worksheet = workbook.addWorksheet(sheetName(title));
    worksheet.columns = columns.map(column => ({ header: column.title, key: column.dataIndex, width: 25 }));
    worksheet.addRows(dataSources);
    const buffer = await workbook.xlsx.writeBuffer();
    const exportTitle = `${fileTitle(title)}-数据统计`;
    if (isWriteFile) saveFileWithBlob(new Blob([buffer as ArrayBuffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }), `${exportTitle}.xlsx`);
    return { buffer, title: exportTitle };
}

function saveFileWithBlob(blob: Blob, fileName: string) {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.download = fileName;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function excelToZip({ buffer, title }: Awaited<ReturnType<typeof jsonToExcel>>) {
    const zip = new JSZip();
    zip.file(`${title}.xlsx`, buffer);
    saveFileWithBlob(await zip.generateAsync({ type: 'blob' }), `${title}.zip`);
}
