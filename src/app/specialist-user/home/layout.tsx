export default function SpecialistHomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="-mt-1 w-full pb-1 lg:-mt-2 lg:pb-0">{children}</div>
  );
}