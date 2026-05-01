// ============================================
// 我的日记本:逻辑代码
// ============================================

// localStorage(浏览器本地存储)里存日记用的"钥匙"
// localStorage 是浏览器自带的小仓库,关掉网页数据也还在,
// 用 key/value(钥匙/内容)的方式存,我们这里钥匙叫 'my-diary-data'
const STORAGE_KEY = 'my-diary-data';


// ---------- 数据读写函数 ----------

// 读取所有日记,返回一个数组
function loadDiaries() {
  const text = localStorage.getItem(STORAGE_KEY);
  // 第一次打开,还什么都没存过 → 返回空数组
  if (!text) return [];
  // JSON.parse:把存的字符串还原成数组/对象
  return JSON.parse(text);
}

// 保存所有日记(传入一个数组)
function saveDiaries(diaries) {
  // JSON.stringify:把数组/对象转成字符串才能存进 localStorage
  localStorage.setItem(STORAGE_KEY, JSON.stringify(diaries));
}


// ---------- 工具函数:把今天格式化成 "2026年5月1日" ----------

function formatToday() {
  const d = new Date();
  // getMonth() 返回 0-11,所以要 +1 才是真实月份
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
}


// ---------- 视图切换 ----------

// 取得 3 个视图的元素(只取一次,后面反复用)
const viewList = document.querySelector('.view-list');
const viewDetail = document.querySelector('.view-detail');
const viewEdit = document.querySelector('.view-edit');

// 显示某个视图,其他都隐藏
// 参数 name 取值:'list' / 'detail' / 'edit'
function showView(name) {
  viewList.hidden = (name !== 'list');
  viewDetail.hidden = (name !== 'detail');
  viewEdit.hidden = (name !== 'edit');
}


// ---------- 编辑表单的辅助函数 ----------

// 清空编辑表单(每次打开"写日记"时调用,免得留有上次内容)
function clearEditForm() {
  document.getElementById('title-input').value = '';
  document.getElementById('content-input').value = '';
  // 把所有心情单选框都取消选中
  document.querySelectorAll('input[name="mood"]').forEach(radio => {
    radio.checked = false;
  });
}


// ---------- 绑定按钮事件 ----------

// "+ 写日记" 按钮:打开编辑页
document.getElementById('btn-new').addEventListener('click', () => {
  clearEditForm();
  showView('edit');
});

// 编辑页"取消"按钮:回到列表(不保存)
document.getElementById('btn-cancel').addEventListener('click', () => {
  showView('list');
});

// 编辑页"保存"按钮:把日记存进 localStorage
document.getElementById('btn-save').addEventListener('click', () => {
  // 取出表单里的内容,trim() 去掉前后空格
  const title = document.getElementById('title-input').value.trim();
  const content = document.getElementById('content-input').value.trim();
  const moodInput = document.querySelector('input[name="mood"]:checked');
  const mood = moodInput ? moodInput.value : '';

  // 简单校验:三项都得有
  if (!mood) {
    alert('请选一个心情吧');
    return;
  }
  if (!title) {
    alert('给日记起个标题');
    return;
  }
  if (!content) {
    alert('内容还是空的哦');
    return;
  }

  // 组装新日记对象
  const newDiary = {
    id: Date.now(),         // 时间戳:1970 年到现在的毫秒数,不会重复,用作唯一编号
    title: title,
    content: content,
    mood: mood,
    date: formatToday()
  };

  // 读出现有列表 → 把新日记加到最前面 → 存回去
  const diaries = loadDiaries();
  diaries.unshift(newDiary);  // unshift:把元素加到数组最前面(对应 push 是加到最后)
  saveDiaries(diaries);

  // 切回列表(列表显示真实数据是下一步的事,所以现在还看不到新日记)
  showView('list');
});
