import { motion } from 'framer-motion';
import HeroBanner from '../../components/home/HeroBanner';
import TopScholarships from '../../components/home/TopScholarships';
import Testimonials from '../../components/home/Testimonials';
import FAQSection from '../../components/home/FAQSection';

const Motion = motion;

const Home = () => (
  <Motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 0.8 }}
    className="min-h-screen bg-gray-50 dark:bg-gray-900"
  >
    <HeroBanner />
    <TopScholarships />
    <Testimonials />
    <FAQSection />
  </Motion.div>
);

export default Home;
