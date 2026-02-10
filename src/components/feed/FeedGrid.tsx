interface FeedGridProps {
  children: React.ReactNode;
}

export default function FeedGrid({ children }: FeedGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {children}
    </div>
  );
}
