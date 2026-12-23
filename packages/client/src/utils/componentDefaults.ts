import {
    alertComponentDefaultConfig, cardComponentDefaultConfig, checkboxComponentDefaultConfig,
    emptyComponentDefaultConfig, getDefaultValueByConfig, imageComponentDefaultConfig,
    inputComponentDefaultConfig, listComponentDefaultConfig, qrCodeComponentDefaultConfig,
    radioComponentDefaultConfig, richTextComponentDefaultConfig, selectComponentDefaultConfig,
    splitComponentDefaultConfig, swiperComponentDefaultConfig, textAreaComponentDefaultConfig,
    textComponentDefaultConfig, videoComponentDefaultConfig,
} from '@lowcode/share';
import type { TComponentTypes } from '@lowcode/share';

const configs = {
    video: videoComponentDefaultConfig, image: imageComponentDefaultConfig,
    swiper: swiperComponentDefaultConfig, card: cardComponentDefaultConfig,
    list: listComponentDefaultConfig, titleText: textComponentDefaultConfig,
    split: splitComponentDefaultConfig, empty: emptyComponentDefaultConfig,
    richText: richTextComponentDefaultConfig, qrcode: qrCodeComponentDefaultConfig,
    alert: alertComponentDefaultConfig, input: inputComponentDefaultConfig,
    textArea: textAreaComponentDefaultConfig, radio: radioComponentDefaultConfig,
    checkbox: checkboxComponentDefaultConfig, select: selectComponentDefaultConfig,
} satisfies Record<TComponentTypes, unknown>;

export function createComponentProps(type: TComponentTypes, id: string) {
    // Store the same serializable defaults that the editor displays, with independent arrays.
    return { ...JSON.parse(JSON.stringify(getDefaultValueByConfig(configs[type]))), id };
}
