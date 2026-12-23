/**
 * 根据传入的字符串计算值
 * @param str 传入的字符串
 * @returns 计算后的值
 */
export function calcValueByString(str: string) {
    let value;
    if (/^\d+$/.test(str)) {
        value = Number(str);
    } else if (['true', 'false'].includes(str)) {
        value = str === 'true';
    } else {
        value = str;
    }
    return value;
}

/**
 * 根据传入的字符串计算数据类型
 * @param str 传入的字符串
 * @returns 计算后的数据类型(string, number, boolean)
 */
export function calcTypeByString(str: string) {
    let type;
    if (/^\d+$/.test(str)) {
        type = 'number';
    } else if (['true', 'false'].includes(str)) {
        type = 'boolean';
    }
    return type ?? 'string';
}