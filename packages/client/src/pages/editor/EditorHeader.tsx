import Left from "./header/Left";
import Center from "./header/Center";
import Right from "./header/Right";
import HeaderBar from '../../components/HeaderBar';


function EditorHeader() {
    return (
        <HeaderBar leading={
            <div className="editor-direction-one__header-leading">
                <Right />
                <Left />
            </div>
        } actions={<Center />} />
    );
}

export default EditorHeader;
