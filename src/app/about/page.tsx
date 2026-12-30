import PageText from "@/components/page-text";
export default function Page() {
  return <div className="wrap py-12"><h1 className="text-2xl font-bold">About DEWEL</h1><PageText slug="about" fallback="The official description will be supplied by DEWEL." /></div>;
}
