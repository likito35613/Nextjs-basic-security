import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const eslintConfig = [
  {
    // examples/ เป็น "โค้ดตัวอย่างสำหรับอ่าน" ไม่ได้ถูก build และไม่ได้ติดตั้ง mssql/mysql2
    // จึงต้องกันออกจากทั้ง tsconfig และ eslint
    ignores: ['.next/**', 'node_modules/**', 'examples/**', 'logs/**'],
  },
  ...nextCoreWebVitals,
  ...nextTypescript,
];

export default eslintConfig;
