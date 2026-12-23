import {
    AlertComponent,
    CardComponent, CheckboxComponent,
    EmptyComponent,
    ImageComponent, InputComponent,
    ListComponent, QrCodeComponent,
    RadioComponent,
    SelectComponent,
    SplitComponent,
    SwiperComponent, TextAreaComponent,
    TextComponent,
    VideoComponent,
    RichTextComponent
} from "..";
import type {TComponentTypes} from "..";
import type {FC} from "react";

// 组件的出口，各个组件的类型和组件的映射
// @ts-ignore
export const componentList: Record<TComponentTypes, FC<any>> = {
    video: VideoComponent,
    image: ImageComponent,
    swiper: SwiperComponent,
    card: CardComponent,
    list: ListComponent,
    titleText: TextComponent,
    split: SplitComponent,
    empty: EmptyComponent,
    richText: RichTextComponent,
    qrcode: QrCodeComponent,
    alert: AlertComponent,
    input: InputComponent,
    textArea: TextAreaComponent,
    radio: RadioComponent,
    checkbox: CheckboxComponent,
    select: SelectComponent,
};