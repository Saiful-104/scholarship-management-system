import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import useAuth from "../hooks/useAuth";
import useAxiosSecure from "../hooks/useAxiosSecure";
import Container from "../components/shared/Container";
import Heading from "../components/shared/Heading";
import Button from "../components/shared/button/Button";

const PaymentSuccess = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const axiosSecure = useAxiosSecure();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [applicationData, setApplicationData] = useState(null);
  const [scholarshipData, setScholarshipData] = useState(null);

  useEffect(() => {
    let active = true;

    const verifyPayment = async () => {
      try {
        const params = new URLSearchParams(location.search);
        const sessionId = params.get("session_id");
        const isFree = params.get("free") === "true";
        const scholarshipId = params.get("scholarshipId");

        if (!user?.email) {
          setMessage("Sign in again to verify this application.");
          return;
        }

        if (isFree && scholarshipId) {
          const { data } = await axiosSecure.get(
            `/my-applications/${encodeURIComponent(user.email)}`,
          );
          const application = data.data?.find(
            item =>
              item.scholarshipId === scholarshipId &&
              item.paymentStatus === "paid" &&
              Number(item.applicationFees) === 0,
          );
          if (!application) {
            setMessage("The free application could not be verified.");
            return;
          }

          const scholarshipResponse = await axiosSecure.get(
            `/scholarships/${scholarshipId}`,
          );
          const scholarship = scholarshipResponse.data.data;
          setScholarshipData(scholarship);
          setApplicationData({
            scholarshipName: scholarship.scholarshipName,
            universityName: scholarship.universityName,
            amount: 0,
          });
          setMessage("Application submitted successfully! No payment required.");
          return;
        }

        if (!sessionId) {
          setMessage("No payment session found.");
          return;
        }

        const { data } = await axiosSecure.post("/payment-success", { sessionId });
        if (!data.success || !data.scholarshipId) {
          setMessage(data.message || "Payment could not be verified.");
          return;
        }

        const scholarshipResponse = await axiosSecure.get(
          `/scholarships/${data.scholarshipId}`,
        );
        const scholarship = scholarshipResponse.data.data;
        setScholarshipData(scholarship);
        setApplicationData({
          scholarshipName: scholarship.scholarshipName,
          universityName: scholarship.universityName,
          amount: data.paidAmount,
        });
        setMessage("Payment successful! Your application has been saved.");
      } catch (err) {
        console.error("Payment verification error:", err);
        setMessage(err.response?.data?.message || "Error verifying payment.");
      } finally {
        if (active) setLoading(false);
      }
    };

    verifyPayment();
    return () => {
      active = false;
    };
  }, [location.search, axiosSecure, user]);

  if (loading) {
    return (
      <Container>
        <div className="max-w-2xl mx-auto mt-20 text-center">
          <p className="text-lg">Verifying payment...</p>
          <div className="mt-4">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </div>
      </Container>
    );
  }

  // Determine which data to display
  const displayData = applicationData || (scholarshipData ? {
    scholarshipName: scholarshipData.scholarshipName,
    universityName: scholarshipData.universityName,
    amount: scholarshipData.applicationFees || 0
  } : null);

  return (
    <Container>
      <div className="max-w-2xl mx-auto mt-10 md:mt-20 text-center">
        <div className="mb-8">
          {message.includes("successful") ? (
            <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>
          ) : (
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </div>
          )}
          
          <Heading 
            title={message.includes("successful") ? "Payment Successful!" : "Payment Status"} 
            subtitle={message} 
          />
        </div>
        
        {displayData && (
          <div className="mt-8 bg-white rounded-xl shadow-lg p-6 text-left">
            <h3 className="text-xl font-bold mb-4">Application Details</h3>
            <div className="space-y-3">
              <div className="flex justify-between py-2">
                <span className="font-semibold">Scholarship:</span>
                <span className="font-medium">{displayData.scholarshipName}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-semibold">University:</span>
                <span className="font-medium">{displayData.universityName}</span>
              </div>
              <div className="flex justify-between py-2 border-t pt-3 mt-3">
                <span className="font-bold">Amount Paid:</span>
                <span className="text-xl font-bold text-green-600">
                  ${displayData.amount}
                </span>
              </div>
            </div>
          </div>
        )}
        
        <div className="mt-10 space-y-3">
          <Button
            label="Go to My Applications"
            className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg font-semibold"
            onClick={() => navigate("/dashboard/my-applications")}
          />
          <Button
            label="Browse More Scholarships"
            className="bg-gray-600 hover:bg-gray-700 px-8 py-3 rounded-lg font-semibold"
            onClick={() => navigate("/scholarships")}
          />
          <div className="pt-4">
            <button
              onClick={() => navigate("/dashboard")}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    </Container>
  );
};

export default PaymentSuccess;