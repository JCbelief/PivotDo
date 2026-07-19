import { defineConfig } from 'vite';
import path from 'node:path';
import fs from 'node:fs/promises';

// 自定义一个极简的静态资源复制插件
const copyAssetsPlugin = () => ({
    name: 'copy-main-assets',
    async writeBundle(){
        const srcDir = path.resolve(__dirname, 'assets/icon');
        const destDir = path.resolve(__dirname, '.vite/build/assets/icon');

        try{
            await fs.mkdir(destDir, { recursive: true });

            // 将源码目录下的图标复制到vite构建输出目录
            await fs.cp(srcDir, destDir, { recursive: true });
        }catch(err)
        {
            console.log("复制icon图标失败", err);
        }
    },
});

// https://vitejs.dev/config
export default defineConfig({
    plugins: [
        copyAssetsPlugin(),
    ]
});
