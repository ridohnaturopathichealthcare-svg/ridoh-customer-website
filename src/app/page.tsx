import React from "react";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import AboutSection from "@/components/AboutSection";
import ServicesSection from "@/components/ServicesSection";
import ProgrammesSection from "@/components/ProgrammesSection";
import VitalKitsSection from "@/components/VitalKitsSection";
import WhyChooseUs from "@/components/WhyChooseUs";
import FaqSection from "@/components/FaqSection";
import RegistrationForm from "@/components/RegistrationForm";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="flex-grow">
        <Hero />
        <AboutSection />
        <ServicesSection />
        <ProgrammesSection />
        <VitalKitsSection />
        <WhyChooseUs />
        <FaqSection />
        <RegistrationForm />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
