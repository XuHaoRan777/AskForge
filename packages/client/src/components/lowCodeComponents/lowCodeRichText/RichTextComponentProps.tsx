import {fillComponentPropsByConfig, IRichTextComponentProps, richTextComponentDefaultConfig} from "@lowcode/share";
import {useMemo, useRef} from "react";
import ReactQuill from "react-quill-new";
import {useStoreComponents} from "../../../hooks";
import "react-quill-new/dist/quill.snow.css";


export default function RichTextComponentProps(_props: IRichTextComponentProps) {
    const props = useMemo(() => {
        return fillComponentPropsByConfig(_props, richTextComponentDefaultConfig);
    }, [_props]);

    const { updateCurrentComponent } = useStoreComponents();

    // 使用 React.forwardRef 直接获取 Quill 实例
    const editorRef = useRef(null);

    // react-quill工具配置
    const reactQuillModules = {
        toolbar: [
            [
                {header: [1, 2, 3, 4, 5, 6, false]},
                "bold",
                "italic",
                "underline",
                { color: [] },
                { background: [] },
                { align: [] },
                { list: "ordered" },
                { list: "bullet" },
                { font: [] },
            ],
            ["code-block", "link"],
        ],
    };

    return(
        <div className={"flex items-center justify-center h-full"}>
            <ReactQuill
                className={"h-[200px]"}
                theme={"snow"}
                value={props.content.value}
                onChange={(_value, _delta, _source, editor) => {
                    updateCurrentComponent({content: editor.getHTML()})
                }}
                ref={editorRef}
                placeholder={"请输入内容"}
                modules={reactQuillModules}
            />
        </div>
    );
}
