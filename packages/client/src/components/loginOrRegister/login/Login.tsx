import PasswordLogin from "./PasswordLogin";
import {useTitle} from "ahooks";

function Login() {

    useTitle("登录");

    return <PasswordLogin />;
}
export default Login;
