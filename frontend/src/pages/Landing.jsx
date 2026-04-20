import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const scanTypes = [
  {
    type: 'ct',
    label: 'CT Scan',
    description: 'Computed Tomography scans for detailed cross-sectional body images',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3v18m0 0h10a2 2 0 002-2v-4m-12 4H5a2 2 0 01-2-2v-4m14 4V9m0 0H5" />
      </svg>
    ),
    gradient: 'from-purple-500 to-indigo-600',
    bg: 'from-purple-50 to-indigo-50 dark:from-purple-900/20 dark:to-indigo-900/20',
    border: 'border-purple-100 dark:border-purple-800/40',
    features: ['Brain & Skull', 'Chest & Lungs', 'Abdomen & Pelvis'],
  },
  {
    type: 'mri',
    label: 'MRI Scan',
    description: 'Magnetic Resonance Imaging for soft tissue and neurological analysis',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    gradient: 'from-sky-500 to-teal-500',
    bg: 'from-sky-50 to-teal-50 dark:from-sky-900/20 dark:to-teal-900/20',
    border: 'border-sky-100 dark:border-sky-800/40',
    features: ['Brain & Spine', 'Joints & Muscles', 'Cardiovascular'],
  },
  {
    type: 'xray',
    label: 'X-Ray',
    description: 'Standard radiographs for bones, chest and common medical screenings',
    icon: (
      <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
    gradient: 'from-teal-500 to-emerald-500',
    bg: 'from-teal-50 to-emerald-50 dark:from-teal-900/20 dark:to-emerald-900/20',
    border: 'border-teal-100 dark:border-teal-800/40',
    features: ['Chest & Lungs', 'Bone Fractures', 'Dental & Skull'],
  },
];

const stats = [
  { value: '99.2%', label: 'Accuracy Rate' },
  { value: '<30s', label: 'Analysis Time' },
  { value: '150K+', label: 'Scans Analyzed' },
  { value: '50+', label: 'Conditions Detected' },
];

const Landing = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleScanClick = (type) => {
    if (isAuthenticated) {
      navigate(`/upload/${type}`);
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen">
      {/* ─── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-sky-900 to-slate-900 pt-24 pb-20">
        {/* Background decoration */}
        <div className="absolute inset-0 bg-hero-pattern opacity-30"></div>
        <div className="absolute top-1/4 -right-20 w-80 h-80 bg-sky-500/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 -left-20 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl"></div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-sky-500/10 border border-sky-500/20 text-sky-400 text-sm font-medium mb-6 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
            AI-Powered Medical Analysis
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white mb-6 leading-tight animate-slide-up">
            Instadex –{' '}
            <span className="bg-gradient-to-r from-sky-400 to-teal-400 bg-clip-text text-transparent">
              AI Powered
            </span>
            <br />
            Scan Analysis
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto mb-10 leading-relaxed animate-fade-in">
            Upload your CT, MRI, or X-Ray scans and receive instant AI-driven diagnoses explained in simple, 
            understandable language. No medical jargon.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up">
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              id="hero-cta-primary"
              className="btn-primary text-base px-8 py-4 rounded-2xl shadow-lg shadow-sky-500/30 hover:shadow-sky-500/50 transition-all duration-300"
            >
              {isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}
            </Link>
            <Link
              to="/login"
              id="hero-cta-secondary"
              className="px-8 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/20 transition-all duration-300 text-base backdrop-blur-sm"
            >
              Sign In
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mt-16 animate-fade-in">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl font-black text-white mb-1">{stat.value}</div>
                <div className="text-sm text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Scan Type Cards ─────────────────────────────────────────────── */}
      <section className="py-20 bg-slate-50 dark:bg-slate-900" id="scan-types">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-slate-800 dark:text-slate-100 mb-4">
              Choose Your Scan Type
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-lg max-w-xl mx-auto">
              Our AI model is trained on millions of medical images across all major scan modalities.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {scanTypes.map((scan) => (
              <button
                key={scan.type}
                id={`scan-card-${scan.type}`}
                onClick={() => handleScanClick(scan.type)}
                className={`group text-left p-8 rounded-3xl bg-gradient-to-br ${scan.bg} border ${scan.border} hover:-translate-y-2 hover:shadow-2xl transition-all duration-300 cursor-pointer w-full`}
              >
                {/* Icon */}
                <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${scan.gradient} text-white mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  {scan.icon}
                </div>

                <h3 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-3">
                  {scan.label}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
                  {scan.description}
                </p>

                {/* Feature list */}
                <ul className="space-y-2 mb-6">
                  {scan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                      <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>

                <div className={`flex items-center gap-2 text-sm font-semibold bg-gradient-to-r ${scan.gradient} bg-clip-text text-transparent group-hover:gap-3 transition-all duration-200`}>
                  Analyze Now
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ─── How It Works ─────────────────────────────────────────────────── */}
      <section className="py-20 bg-white dark:bg-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-slate-800 dark:text-slate-100 mb-4">How It Works</h2>
            <p className="text-slate-500 dark:text-slate-400 text-lg">Three simple steps to AI-powered insights</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            {[
              {
                step: '01',
                title: 'Upload Your Scan',
                desc: 'Drag and drop your DICOM (.dcm) or JPG scan file. We accept CT, MRI, and X-Ray formats.',
                color: 'text-sky-600 dark:text-sky-400',
                bg: 'bg-sky-50 dark:bg-sky-900/20',
              },
              {
                step: '02',
                title: 'AI Analysis',
                desc: 'Our advanced AI model processes your scan using state-of-the-art deep learning algorithms.',
                color: 'text-teal-600 dark:text-teal-400',
                bg: 'bg-teal-50 dark:bg-teal-900/20',
              },
              {
                step: '03',
                title: 'Get Your Report',
                desc: 'Receive a detailed, easy-to-understand report with confidence scores and recommendations.',
                color: 'text-emerald-600 dark:text-emerald-400',
                bg: 'bg-emerald-50 dark:bg-emerald-900/20',
              },
            ].map((item, i) => (
              <div key={i} className="relative">
                <div className="card text-center p-8 hover:shadow-lg transition-shadow duration-300">
                  <div className={`inline-flex w-16 h-16 rounded-2xl ${item.bg} items-center justify-center mb-6`}>
                    <span className={`text-2xl font-black ${item.color}`}>{item.step}</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-3">{item.title}</h3>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
                {i < 2 && (
                  <div className="hidden md:block absolute top-1/2 -right-4 transform -translate-y-1/2 z-10">
                    <svg className="w-8 h-8 text-slate-300 dark:text-slate-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CTA Banner ────────────────────────────────────────────────────── */}
      <section className="py-20 bg-gradient-to-r from-sky-600 to-teal-600">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-4">Ready to analyze your scan?</h2>
          <p className="text-sky-100 text-lg mb-8 max-w-xl mx-auto">
            Join thousands of patients and doctors who trust Instadex for fast, accurate medical scan analysis.
          </p>
          <Link
            to={isAuthenticated ? '/dashboard' : '/register'}
            id="cta-banner-btn"
            className="inline-flex items-center gap-2 bg-white text-sky-600 font-bold py-4 px-10 rounded-2xl hover:bg-sky-50 transition-all duration-300 shadow-lg hover:shadow-xl text-lg"
          >
            Start Free Analysis
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.293 5.293a1 1 0 011.414 0l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
          </Link>
        </div>
      </section>
    </div>
  );
};

export default Landing;
