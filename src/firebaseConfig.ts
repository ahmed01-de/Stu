// ضع هنا إعدادات مشروع Firebase الخاص بالمركز (Project settings ← Your apps ← Web app).
// ما دامت apiKey فارغة يعمل التطبيق في "وضع التجربة" وتُحفظ البيانات على الجهاز فقط.
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

export const firebaseEnabled = firebaseConfig.apiKey.length > 0;
