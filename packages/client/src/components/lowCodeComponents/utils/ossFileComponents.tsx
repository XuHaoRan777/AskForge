import {useRequest} from "ahooks";
import {App, Modal, Upload, Image, UploadFile, Input} from "antd";
import {FC, useEffect, useEffectEvent, useState} from "react";
import {UploadType, IResources} from "@lowcode/share";
import {CloudUploadOutlined, LoadingOutlined, PlusOutlined} from "@ant-design/icons";
import {deleteResource, getResources} from "../../../api/resource";
import {BASE_URL} from "../../../utils/request";
import {authStore} from "../../../hooks";
import {UploadChangeParam} from "antd/es/upload";


// 资源管理子组件详细逻辑
interface UploadComponentProps {
    visible?: boolean; // 是否显示资源管理弹窗
    type: UploadType; // 资源类型
    onCancel?: () => void; // 取消回调
    value?: string; // 表单FileModalInput值（当前文件 URL）
    onChange?: (url: string) => void; // 用于更新FileModalInput表单值
}
const { Search } = Input;
export const FileModalInput: FC<UploadComponentProps> = ({ type, value, onChange }) => {
    const [visible, setVisible] = useState(false);
    const [currentImageUrl, setCurrentImageUrl] = useState<string>(value || '');

    // 点击搜索按钮，打开资源管理弹窗
    function handleSearch() {
        setVisible(true);
    }

    // 拓展 onChange 函数
    function handleOnChange(url: string) {
        setCurrentImageUrl(url); // 更新本地状态以显示选中的文件 URL
        if (onChange) {
            onChange(url); // 确保调用 onChange 来更新父组件的值
        }
        setVisible(false); // 关闭弹窗
    }

    return (
        <>
            <Search
                placeholder={`请选择或上传${type === "image" ? "图片" : "视频"}`}
                value={currentImageUrl ? currentImageUrl : value}
                enterButton={<CloudUploadOutlined />}
                onSearch={handleSearch}
            />
            <UploadComponent
                visible={visible}
                type={type}
                onCancel={() => setVisible(false)}
                onChange={handleOnChange}
            />
        </>
    );
};

// 资源管理子组件，表单使用
export const UploadComponent: FC<UploadComponentProps> = (
    { visible, type, onCancel, onChange }) => {
    const {message, modal} = App.useApp();

    // 上传资源类型
    const typeName = type === "image" ? "图片" : "视频";
    // 资源列表
    const [resources, setResources] = useState<IResources[]>([]);
    // 预览图片
    const [previewOpen, setPreviewOpen] = useState(false);
    // 预览图片地址
    const [previewImage, setPreviewImage] = useState<string>("");
    // 当前选择的文件
    const [selectedFile, setSelectedFile] = useState<UploadFile | null>(null);
    // 测试数据
    const [fileList, setFileList] = useState<UploadFile[]>([
        {
            uid: '-1',
            name: 'image.png',
            status: 'done',
            url: 'https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png',
        },
        {
            uid: '-xxx',
            percent: 50,
            name: 'image.png',
            status: 'uploading',
            url: 'https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png',
        },
        {
            uid: '-5',
            name: 'image.png',
            status: 'error',
            url: 'https://zos.alipayobjects.com/rmsportal/jkjgkEfvpUPVyRjUImniVslZfWPnJuuZ.png',
        },
    ]);

    // 获取资源接口
    const { run: execGetResources } =
        useRequest(async () => await getResources(type), {
            manual: true,
            onSuccess: ({ data }) => {
                setResources(data);
            }
        });
    const refreshResources = useEffectEvent(execGetResources);

    // 打开资源弹窗时获取资源
    useEffect(() => {
        if (visible) {
            refreshResources();
        }
    }, [visible]);

    // 获取资源/资源列表变动，重新设置展示列表 fileList
    useEffect(() => {
        const newFileList: UploadFile[] = resources.map(({id, name, url}) => {
            return {
                uid: id+'',
                name: name,
                status: 'done',
                url: url,
                thumbUrl: getVideoFirstFrameOrImage(url, type),
            };
        });
        setFileList(newFileList);
    }, [resources, type]);

    // 如果是图片直接地址显示，如果是视频则截取视频第一帧作为封面
    function getVideoFirstFrameOrImage(url: string, type: UploadType) {
        return type === "image"
            ? url
            : `${url}?spm=qipa250&x-oss-process=video/snapshot,t_0,f_png,w_0,h_0,m_fast`;
    }

    // 预览图片
    const handlePreview = async (file: UploadFile) => {
        setPreviewImage(file.thumbUrl || '');
        setPreviewOpen(true);
    };

    // 上传资源改变
    // Upload 组件可以是受控的或非受控的：
    // 非受控组件：如果你不显式控制 fileList，Upload 组件会自行管理文件列表的状态。它的 onChange 会自动进行内部状态的更新和管理。
    // 受控组件：如果你显式地控制 fileList，那么 Upload 组件就会依赖你传递的 fileList 进行更新。
    // 在非受控的情况下，如果你只是简单地打印参数而没有对 fileList 进行任何赋值操作，那么 React 并不知道组件的状态发生了变化，因此它不会触发 Upload 的重渲染。
    // 而当显式对 fileList 进行赋值时，组件变成受控的，React 检测到状态变化，于是就会重新渲染，并且能够正常触发 onChange 的每一步操作
    const handleUploadChange = (param: UploadChangeParam) => {
        const _file:UploadFile = param.file;
        if(_file.status === 'uploading'){
            // 上传中
            // 修改fileList中最后一个文件的percent
            setFileList([
                ...param.fileList.slice(0, -1),
                {..._file, percent: 70},
            ]);
            return;
        }else if(_file.status === 'error'){
            // 上传失败
            message.error(_file.response?.msg || '上传失败，请重试');
            // 去掉文件列表最后一个错误文件
            setFileList(param.fileList.slice(0, -1));
            return;
        }else if(_file.status === 'done'){
            // 上传成功
            if(_file.response.code === 0){
                message.success(_file.response?.msg || '上传成功');
            }else {
                // 组件上传流程完毕但是后端返回错误
                message.error(_file.response?.msg || '上传失败，请重试');
            }
        }else if(_file.status === 'removed'){
            // 删除文件
        }
        execGetResources();
    };

    // 删除文件的回调函数
    const handleRemove = (file: UploadFile): Promise<boolean | void> => {
        return new Promise((resolve) => {
            modal.confirm({
                title: '确认删除',
                content: `你确定要删除${typeName}吗？`,
                okText: '确认',
                cancelText: '取消',
                onOk: async () => {
                    try {
                        await deleteResource(file.uid)
                            .then(({data}) => {
                                message.success(data?.msg || '删除成功');
                                // 如果当前选择的是删除的文件，取消选择
                                if(selectedFile?.uid === file.uid){
                                    setSelectedFile(null);
                                }
                            });
                        resolve(true); // 删除成功，继续移除文件
                    } catch {
                        resolve(true); // 删除失败
                    }
                },
                onCancel: () => {
                    // console.log(file.name);
                    resolve(false); // 用户取消删除操作
                },
            });
        });
    };

    // 处理文件的选择操作
    const handleSelectFile = (file: UploadFile) => {
        if (selectedFile?.uid === file.uid) {
            // 如果当前文件已被选中，再次点击取消选中
            setSelectedFile(null);
        } else {
            setSelectedFile(file);
            // message.success(`已选中文件: ${file.name}`);
        }
    };

    return (
        <Modal
            title={`选择或上传${typeName}`}
            open={visible}
            onOk={() => {
                // 选择图片后关闭，根据传入的回调函数返回图片地址
                if (onChange) {
                    onChange(selectedFile?.url || '');
                }
            }}
            onCancel={onCancel}
            cancelButtonProps={{ hidden: true }}
            className={""}
        >
            <Upload
                multiple
                action={`${BASE_URL}/resources/upload`}
                headers={{ Authorization: authStore.token }}
                data={{type}}
                fileList={fileList}
                accept={type === "image" ? "image/*" : "video/*"}
                listType="picture-card" // 上传列表的内建样式，支持三种基本样式 text, picture 和 picture-card
                onPreview={handlePreview} // 点击文件链接或预览图标时的回调
                onChange={handleUploadChange} // 上传文件改变时的回调，上传每个阶段都会触发该事件
                className={"order-first min-h-[200px] max-h-[330px] overflow-y-scroll"} // 让上传按钮始终位于第一个
                onRemove={handleRemove}
                itemRender={(originNode, file) => {
                    if (file.status === 'uploading') {
                        // 重新设置上传中样式
                        return (
                            <div className="flex flex-col items-center" key={file.uid} style={{ textAlign: 'center' }}>
                                <div className="w-full text-center mt-3">
                                    <div>
                                        <LoadingOutlined className={"text-5xl text-blue-400"}/>
                                    </div>
                                    <p className="mt-1 text-center">uploading...</p>
                                </div>
                            </div>
                        );
                    } else {
                        return (
                            <div
                                key={file.uid}
                                onClick={() => handleSelectFile(file)}
                                className={`rounded-lg cursor-pointer hover:bg-blue-50 h-[102px] w-[102px] overflow-hidden ${
                                    file.uid === selectedFile?.uid && 'border border-blue-500 bg-blue-100'
                                }`}
                            >
                                {originNode}
                            </div>
                        );
                    }
                }}
            >
                <button style={{border: 0, background: 'none'}} type="button">
                    <PlusOutlined/>
                    <div style={{marginTop: 8}}>Upload</div>
                </button>
            </Upload>
            {previewImage && (
                <Image
                    className={""}
                    wrapperStyle={{display: 'none'}}
                    src={previewImage}
                    preview={{
                        open: previewOpen,
                        onOpenChange: (open) => setPreviewOpen(open),
                        afterOpenChange: (visible) => !visible && setPreviewImage(''),
                    }}
                />
            )}
        </Modal>
    );
};
