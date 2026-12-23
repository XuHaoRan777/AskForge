import {TBasicComponentConfig, TComponentTypes} from "@lowcode/share";
import {FC} from "react";
import VideoComponentProps from "../lowCodeVideo/videoComponentProps";
import ImageComponentProps from "../lowCodeImage/ImageComponentProps";
import SwiperComponentProps from "../lowCodeSwiper/SwiperComponentProps";
import CardComponentProps from "../lowCodeCard/CardComponentProps";
import ListComponentProps from "../lowCodeList/ListConponentProps";
import TextComponentProps from "../lowCodeText/TextComponentProps";
import SplitComponentProps from "../lowCodeSplit/SplitComponentProps";
import EmptyComponentProps from "../lowCodeEmpty/EmptyComponentProps";
import RichTextComponentProps from "../lowCodeRichText/RichTextComponentProps";
import QrCodeComponentProps from "../lowCodeQrCode/QrCodeComponentProps";
import AlertComponentProps from "../lowCodeAlert/AlertComponentProps";
import InputComponentProps from "../lowCodeInput/InputComponentProps";
import TextAreaComponentProps from "../lowCodeTextArea/TextAreaComponentProps";
import RadioComponentProps from "../lowCodeRadio/RadioComponentProps";
import CheckboxComponentProps from "../lowCodeCheckbox/CheckboxComponentProps";
import SelectComponentProps from "../lwoCodeSelect/SelectComponentProps";



// 组件属性配置
type ComponentPropsEditor = FC<Record<string, unknown>>;

function asComponentPropsEditor<T extends object>(component: FC<T>): ComponentPropsEditor {
    return component as unknown as ComponentPropsEditor;
}

export const componentPropsList: Record<TComponentTypes, ComponentPropsEditor> = {
    video: asComponentPropsEditor(VideoComponentProps),
    image: asComponentPropsEditor(ImageComponentProps),
    swiper: asComponentPropsEditor(SwiperComponentProps),
    card: asComponentPropsEditor(CardComponentProps),
    list: asComponentPropsEditor(ListComponentProps),
    titleText: asComponentPropsEditor(TextComponentProps),
    split: asComponentPropsEditor(SplitComponentProps),
    empty: asComponentPropsEditor(EmptyComponentProps),
    richText: asComponentPropsEditor(RichTextComponentProps),
    qrcode: asComponentPropsEditor(QrCodeComponentProps),
    alert: asComponentPropsEditor(AlertComponentProps),
    input: asComponentPropsEditor(InputComponentProps),
    textArea: asComponentPropsEditor(TextAreaComponentProps),
    radio: asComponentPropsEditor(RadioComponentProps),
    checkbox: asComponentPropsEditor(CheckboxComponentProps),
    select: asComponentPropsEditor(SelectComponentProps),
};

// 获取组件配置属性表单
export function getComponentPropsByType(type: TBasicComponentConfig["type"]) {
    return componentPropsList[type];
}
