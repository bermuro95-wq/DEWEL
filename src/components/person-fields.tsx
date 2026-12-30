export default function PersonFields({ name = "", dob = "", gender = "" }) {
  return <><input name="name" aria-label="Full legal name" placeholder="Full legal name" defaultValue={name} required className="field" />
    <input name="dob" type="date" aria-label="Date of birth" defaultValue={dob} required className="field" />
    <select name="gender" aria-label="Gender (optional)" defaultValue={gender} className="field"><option value="">Gender (optional)</option><option value="female">Female</option><option value="male">Male</option></select></>;
}
