import { createClient } from "@/lib/supabase/server";
export default async function FacilityList() {
  const { data } = await (await createClient()).from("facilities").select("name");
  return <datalist id="facilities">{data?.map((f) => <option key={f.name} value={f.name} />)}</datalist>;
}
