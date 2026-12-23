import { Button } from 'antd';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { questionnaires } from '../../../api/questionnaires';
import { useState } from 'react';

export default function Right() {
  const navigate = useNavigate();
  const location = useLocation();
  const id = Number(useParams().id);
  const newlyCreated = (location.state as { newlyCreated?: boolean } | null)?.newlyCreated === true;
  const [busy, setBusy] = useState(false);
  async function returnToList() {
    if (busy) return;
    setBusy(true);
    try {
      if (newlyCreated) await questionnaires.remove(id);
      navigate('/questionnaires');
    } catch {
      // 请求层会提示删除失败；保留页面以免误以为未保存的问卷已清理。
    } finally { setBusy(false); }
  }
  return <Button loading={busy} onClick={() => void returnToList()}>返回列表</Button>;
}
