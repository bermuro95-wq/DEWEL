import { Mail, Phone, MapPin } from "lucide-react";
import { ContactForm } from "@/components/forms/ContactForm";

export const metadata = { title: "Contact Us" };

export default function ContactPage() {
  return (
    <div className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-dewel-neutral-900">
          Contact Us
        </h1>
        <p className="mt-4 text-lg text-dewel-neutral-600 max-w-2xl">
          Get in touch with the DEWEL programme team. For enrolment questions,
          use the registration flow; for general enquiries, use the form below.
        </p>

        <div className="mt-12 grid gap-12 lg:grid-cols-5">
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-start gap-4">
              <Mail className="h-5 w-5 text-dewel-primary mt-0.5" />
              <div>
                <p className="font-medium text-dewel-neutral-900">Email</p>
                <p className="text-dewel-neutral-600">info@dewel.example</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Phone className="h-5 w-5 text-dewel-primary mt-0.5" />
              <div>
                <p className="font-medium text-dewel-neutral-900">Phone</p>
                <p className="text-dewel-neutral-600">+251 XXX XXX XXX</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <MapPin className="h-5 w-5 text-dewel-primary mt-0.5" />
              <div>
                <p className="font-medium text-dewel-neutral-900">Location</p>
                <p className="text-dewel-neutral-600">Addis Ababa, Ethiopia</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-3">
            <ContactForm />
          </div>
        </div>
      </div>
    </div>
  );
}
