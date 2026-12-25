import { useForm, useWatch } from "react-hook-form";
import { getImageValidationError, imageUpload } from "../../utils";
import useAuth from "../../hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import LoadingSpinner from "../shared/LoadingSpinner";
import toast from "react-hot-toast";
import { TbFidgetSpinner } from "react-icons/tb";
import { HiOutlineCloudUpload, HiOutlinePlus } from "react-icons/hi";
import useAxiosSecure from "../../hooks/useAxiosSecure";
import Container from "../shared/Container";
import Heading from "../shared/Heading";

const AddScholarship = ({
  endpoint = "/scholarships",
  workspaceLabel = "ADMIN WORKSPACE",
  onCreated,
}) => {
  const { user } = useAuth();
  const axiosSecure = useAxiosSecure();

  const {
    isPending,
    mutateAsync,
    reset: mutationReset,
  } = useMutation({
    mutationFn: async (payload) =>
      await axiosSecure.post(endpoint, payload),
    onSuccess: () => {
      toast.success("Scholarship added successfully");
      mutationReset();
      onCreated?.();
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
    control,
    setValue,
    reset,
  } = useForm();
  const imageField = register("image");

  const image = useWatch({ control, name: "image" });

  const onSubmit = async (data) => {
    const {
      scholarshipName,
      universityName,
      universityCountry,
      universityCity,
      universityWorldRank,
      subjectCategory,
      scholarshipCategory,
      degree,
      tuitionFees,
      applicationFees,
      serviceCharge,
      applicationDeadline,
      scholarshipPostDate,
      image,
    } = data;

    try {
      let imageUrl = "";

      if (image && image[0]) {
        imageUrl = await imageUpload(image[0]);
      }

      const scholarshipData = {
        scholarshipName,
        universityName,
        universityImage: imageUrl,
        universityCountry,
        universityCity,
        universityWorldRank: Number(universityWorldRank) || 0,
        subjectCategory,
        scholarshipCategory,
        degree,
        tuitionFees: tuitionFees ? Number(tuitionFees) : 0,
        applicationFees: Number(applicationFees),
        serviceCharge: serviceCharge ? Number(serviceCharge) : 0,
        applicationDeadline,
        scholarshipPostDate: scholarshipPostDate || new Date().toISOString(),
        postedUserEmail: user?.email,
      };

      await mutateAsync(scholarshipData);
      reset();
    } catch (err) {
      toast.error(
        err.response?.data?.message || err.message || "Failed to add scholarship",
      );
    }
  };

  if (isPending) return <LoadingSpinner />;

  const scholarshipCategories = ["Full fund", "Partial", "Self-fund"];
  const degreeOptions = ["Diploma", "Bachelor", "Masters", "PhD"];

  const inputClass =
    "w-full rounded-lg border px-4 py-3 text-sm outline-none transition-all focus:ring-4";

  const labelClass = "mb-2 block text-sm font-semibold";

  const errorClass =
    "mt-1.5 flex items-center gap-1 text-xs font-medium text-red-500";

  return (
    <div className="min-h-screen bg-[var(--app-bg)] py-6 sm:py-8">
      <Container>
        <div className="mb-6 sm:mb-8">
          <Heading
            title="Add New Scholarship"
            subtitle="Create and publish a new scholarship opportunity for students"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-md)]">
          <div
            className="border-b px-5 py-6 sm:px-8 sm:py-7"
            style={{
              backgroundColor: "var(--surface-muted)",
              borderColor: "var(--line)",
            }}
          >
            <div className="max-w-2xl">
              <div
                className="mb-2 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--primary) 15%, var(--surface))",
                  color: "var(--ink)",
                }}
              >
                {workspaceLabel}
              </div>

              <h2
                className="text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: "var(--ink)" }}
              >
                Create scholarship opportunity
              </h2>

              <p
                className="mt-2 text-sm leading-6 sm:text-base"
                style={{ color: "var(--ink-muted)" }}
              >
                Add the details students need to discover and apply with
                confidence.
              </p>
            </div>
          </div>

          <div className="p-5 sm:p-8">
            <form onSubmit={handleSubmit(onSubmit)}>
              <div className="mb-8 border-b border-[var(--line-soft)] pb-5">
                <h3 className="text-lg font-bold text-[var(--ink)]">
                  1. Scholarship Information
                </h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Name the opportunity and define its academic focus.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-2">
                <div className="space-y-6">
                  <div className="border-l-2 border-blue-500 pl-3">
                    <h3 className="text-base font-bold text-[var(--ink)]">
                      University Information
                    </h3>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      Identify the institution and its location.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="scholarshipName" className={labelClass}>
                      Scholarship Name <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="scholarshipName"
                      type="text"
                      placeholder="e.g. Global Excellence Scholarship"
                      className={inputClass}
                      {...register("scholarshipName", {
                        required: "Scholarship name is required",
                      })}
                    />

                    {errors.scholarshipName && (
                      <p className={errorClass}>
                        ⚠ {errors.scholarshipName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="universityName" className={labelClass}>
                      University Name <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="universityName"
                      type="text"
                      placeholder="Enter university name"
                      className={inputClass}
                      {...register("universityName", {
                        required: "University name is required",
                      })}
                    />

                    {errors.universityName && (
                      <p className={errorClass}>
                        ⚠ {errors.universityName.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="universityCountry" className={labelClass}>
                      Country <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="universityCountry"
                      type="text"
                      placeholder="e.g. Canada"
                      className={inputClass}
                      {...register("universityCountry", {
                        required: "Country is required",
                      })}
                    />

                    {errors.universityCountry && (
                      <p className={errorClass}>
                        ⚠ {errors.universityCountry.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="universityCity" className={labelClass}>
                      City
                    </label>

                    <input
                      id="universityCity"
                      type="text"
                      placeholder="e.g. Toronto"
                      className={inputClass}
                      {...register("universityCity")}
                    />
                  </div>

                  <div>
                    <label htmlFor="universityWorldRank" className={labelClass}>
                      University World Rank
                    </label>

                    <input
                      id="universityWorldRank"
                      type="number"
                      placeholder="e.g. 120"
                      className={inputClass}
                      {...register("universityWorldRank")}
                    />
                  </div>

                  <div>
                    <label htmlFor="subjectCategory" className={labelClass}>
                      Subject Category <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="subjectCategory"
                      type="text"
                      placeholder="e.g. Computer Science"
                      className={inputClass}
                      {...register("subjectCategory", {
                        required: "Subject category is required",
                      })}
                    />

                    {errors.subjectCategory && (
                      <p className={errorClass}>
                        ⚠ {errors.subjectCategory.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="border-l-2 border-blue-500 pl-3">
                    <h3 className="text-base font-bold text-[var(--ink)]">
                      3. Academic & Financial Information
                    </h3>
                    <p className="mt-1 text-xs text-[var(--ink-muted)]">
                      Set eligibility, costs, and application timing.
                    </p>
                  </div>
                  <div>
                    <label htmlFor="scholarshipCategory" className={labelClass}>
                      Scholarship Category{" "}
                      <span className="text-red-500">*</span>
                    </label>

                    <select
                      id="scholarshipCategory"
                      className={inputClass}
                      {...register("scholarshipCategory", {
                        required: "Scholarship category is required",
                      })}
                    >
                      <option value="">Select category</option>

                      {scholarshipCategories.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>

                    {errors.scholarshipCategory && (
                      <p className={errorClass}>
                        ⚠ {errors.scholarshipCategory.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="degree" className={labelClass}>
                      Degree <span className="text-red-500">*</span>
                    </label>

                    <select
                      id="degree"
                      className={inputClass}
                      {...register("degree", {
                        required: "Degree is required",
                      })}
                    >
                      <option value="">Select degree</option>

                      {degreeOptions.map((degree) => (
                        <option key={degree} value={degree}>
                          {degree}
                        </option>
                      ))}
                    </select>

                    {errors.degree && (
                      <p className={errorClass}>⚠ {errors.degree.message}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="tuitionFees" className={labelClass}>
                      Tuition Fees{" "}
                      <span className="font-normal text-gray-400">
                        (optional)
                      </span>
                    </label>

                    <input
                      id="tuitionFees"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Enter tuition fees"
                      className={inputClass}
                      {...register("tuitionFees")}
                    />
                  </div>

                  <div>
                    <label htmlFor="applicationFees" className={labelClass}>
                      Application Fees <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="applicationFees"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Enter application fees"
                      className={inputClass}
                      {...register("applicationFees", {
                        required: "Application fees is required",
                        min: {
                          value: 0,
                          message: "Fees must be positive",
                        },
                      })}
                    />

                    {errors.applicationFees && (
                      <p className={errorClass}>
                        ⚠ {errors.applicationFees.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="serviceCharge" className={labelClass}>
                      Service Charge
                    </label>

                    <input
                      id="serviceCharge"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Enter service charge"
                      className={inputClass}
                      {...register("serviceCharge")}
                    />
                  </div>

                  <div>
                    <label htmlFor="applicationDeadline" className={labelClass}>
                      Application Deadline{" "}
                      <span className="text-red-500">*</span>
                    </label>

                    <input
                      id="applicationDeadline"
                      type="date"
                      className={inputClass}
                      {...register("applicationDeadline", {
                        required: "Application deadline is required",
                      })}
                    />

                    {errors.applicationDeadline && (
                      <p className={errorClass}>
                        ⚠ {errors.applicationDeadline.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="scholarshipPostDate" className={labelClass}>
                      Scholarship Post Date
                    </label>

                    <input
                      id="scholarshipPostDate"
                      type="date"
                      className={inputClass}
                      {...register("scholarshipPostDate")}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-10 border-t border-[var(--line-soft)] pt-8">
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-[var(--ink)]">
                    2. University Information
                  </h3>
                  <p className="mt-1 text-sm text-[var(--ink-muted)]">
                    Use the fields above to identify the institution and
                    location.
                  </p>
                </div>
                <div className="mb-6 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                  Academic, financial, and timeline details are grouped in the
                  form for a quick admin review.
                </div>
                <label className={labelClass}>University Image</label>

                <div className="rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/60 p-6 transition-colors hover:border-blue-500 dark:border-blue-900 dark:bg-blue-950/20 dark:hover:border-blue-700 sm:p-8">
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm dark:bg-slate-900 dark:text-blue-400">
                      <HiOutlineCloudUpload className="h-8 w-8" />
                    </div>

                    <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100">
                      Upload University Image
                    </h3>

                    <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">
                      Choose a clear university image to display with the
                      scholarship.
                    </p>

                    <label
                      htmlFor="image"
                      className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-700 hover:shadow-md dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
                    >
                      <HiOutlineCloudUpload className="h-5 w-5" />
                      Choose Image
                      <input
                        className="hidden"
                        type="file"
                        id="image"
                        accept="image/png,image/jpeg,image/webp"
                        {...imageField}
                        onChange={(event) => {
                          imageField.onChange(event);
                          const file = event.target.files?.[0];
                          const validationError = file
                            ? getImageValidationError(file)
                            : null;
                          if (validationError) {
                            setValue("image", null);
                            event.target.value = "";
                            toast.error(validationError);
                          }
                        }}
                      />
                    </label>

                    {image && image.length > 0 && (
                      <div className="mt-4 rounded-full border border-green-200 bg-green-50 px-4 py-2 text-sm font-medium text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-400">
                        ✓ Image selected successfully
                      </div>
                    )}
                    <p className="mt-2 text-xs text-gray-500">
                      PNG, JPG, or WEBP up to 5MB
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 border-t border-[var(--line-soft)] pt-8">
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3.5 text-base font-bold text-white shadow-md transition-all hover:bg-blue-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 dark:bg-blue-500 dark:text-slate-950 dark:hover:bg-blue-400"
                >
                  {isPending ? (
                    <>
                      <TbFidgetSpinner className="animate-spin text-xl" />
                      Adding Scholarship...
                    </>
                  ) : (
                    <>
                      <HiOutlinePlus className="text-xl" />
                      Add Scholarship
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </Container>
    </div>
  );
};

export default AddScholarship;
