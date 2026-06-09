import PublishModule from '../module';

export default function PublishPage() {
  return (
    <div className="h-full overflow-y-auto [-ms-overflow-style:none] [scrollbar-width:none]  [-webkit-scrollbar]:hidden">
      <PublishModule isModel={true} />
    </div>
  );
}
