'use client';
import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { AppWindowIcon, CodeIcon } from 'lucide-react';
import VUploadMultipleImages from '@/components/common/upload/vUploadMultipleImages';

export default function InputPage() {
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">多图上传示例</h1>
        <p className="text-slate-600">鼠标悬停展开图片，移出收起（扑克牌效果）</p>
      </div>

      <Tabs defaultValue="preview">
        <TabsList>
          <TabsTrigger value="preview">
            <AppWindowIcon />
            <span>Preview</span>
          </TabsTrigger>
          <TabsTrigger value="code">
            <CodeIcon />
            Code
          </TabsTrigger>
        </TabsList>

        <TabsContent value="preview" className="mt-6">
          <VUploadMultipleImages
            maxCount={9}
            onChange={images => {
              console.log('上传的图片:', images);
              setUploadedImages(images);
            }}
            showEditButton={true}
          />

          {/* 显示已上传的图片URL */}
          {uploadedImages.length > 0 && (
            <div className="mt-8 p-4 bg-slate-100 rounded-lg">
              <h3 className="text-sm font-semibold mb-2">已上传图片URL:</h3>
              <ul className="space-y-1">
                {/* {uploadedImages.map((url, index) => (
                  <li key={index} className="text-xs text-slate-600 truncate">
                    {index + 1}. {url}
                  </li>
                ))} */}
              </ul>
            </div>
          )}
        </TabsContent>

        <TabsContent value="code" className="mt-6">
          {/* <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg overflow-x-auto">
            <code>{`import VUploadMultipleImages from '@/components/common/upload/vUploadMultipleImages';

function MyComponent() {
  const [images, setImages] = useState<string[]>([]);

  return (
    <VUploadMultipleImages
      maxCount={9}
      onChange={setImages}
      showEditButton={true}
    />
  );
}`}</code>
          </pre> */}
        </TabsContent>
      </Tabs>
    </div>
  );
}
