"use client";

import { useState } from "react";
import { createInquiry } from "@/actions/inquiry-action";
import PrimaryButton from "@/components/ui/primary-button";
import SubmittingLoader from "@/components/dashboard/submitting-loader";
import Swal from "sweetalert2";

const ContactForm = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      await createInquiry(formData);
      setFormData({ name: "", email: "", phone: "", message: "" });
      Swal.fire({
        icon: "success",
        title: "Message Sent!",
        text: "Thank you! Your inquiry has been submitted successfully.",
        confirmButtonColor: "#18181b",
        confirmButtonText: "OK",
      });
    } catch {
      Swal.fire({
        icon: "error",
        title: "Oops...",
        text: "Something went wrong. Please try again.",
        confirmButtonColor: "#18181b",
        confirmButtonText: "OK",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {isSubmitting && <SubmittingLoader status="Sending message" />}

      <div className="grid sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <label className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-gray-400">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            name="name"
            value={formData.name}
            onChange={handleChange}
            className="w-full border border-gray-300 bg-white px-4 py-3.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-900"
            placeholder="Your full name"
            required
            maxLength={30}
          />
        </div>
        <div className="space-y-2">
          <label className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-gray-400">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            className="w-full border border-gray-300 bg-white px-4 py-3.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-900"
            placeholder="you@example.com"
            required
            maxLength={50}
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-gray-400">
          Contact Number <span className="text-red-500">*</span>
        </label>
        <input
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          className="w-full border border-gray-300 bg-white px-4 py-3.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-900"
          placeholder="98XXXXXXXX"
          required
          maxLength={10}
        />
      </div>

      <div className="space-y-2">
        <label className="mb-2 block text-[11px] font-bold uppercase tracking-widest text-gray-400">
          Message <span className="text-red-500">*</span>
        </label>
        <textarea
          name="message"
          value={formData.message}
          onChange={handleChange}
          rows={5}
          placeholder="Tell us how we can help..."
          className="w-full resize-none border border-gray-300 bg-white px-4 py-3.5 text-sm text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-gray-900"
          required
          maxLength={500}
        />
        <p className="text-xs text-gray-400 text-right">
          {formData.message.length}/500 characters
        </p>
      </div>

      <PrimaryButton
        text={isSubmitting ? "Sending..." : "Send Message"}
        type="submit"
        disabled={isSubmitting}
        className="w-full sm:w-auto flex items-center justify-center gap-2"
      />
    </form>
  );
};

export default ContactForm;
