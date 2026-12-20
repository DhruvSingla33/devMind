// Maps route names to URL paths so the web build gets real browser history:
// the address bar updates on navigation, and the browser back/forward
// buttons work like they would on any other website. Native ignores this
// unless a matching deep link comes in (no `prefixes` are registered here,
// so it's a no-op there — this is purely a web-routing fix).
const linking = {
  prefixes: [],
  config: {
    screens: {
      // Deprecated landing page — the new one (Models) now owns "/".
      Welcome: 'welcome',
      Login: 'login',
      Signup: 'signup',
      ForgotPassword: 'forgot-password',
      ResetOtp: 'forgot-password/otp',
      ResetPasswordOtp: 'forgot-password/reset',
      Otp: 'otp',
      PublicBookDetail: 'book/:code',
      PublicChapterReader: 'book/:code/chapter/:chapterNumber',

      // New landing page + interactive models (both stacks)
      Models: '',
      ModelViewer: 'models/:id',

      // Notes (in-app study notes). Note articles themselves are static files
      // under /blogs/*.html; these routes are the in-app list and reader.
      Blog: 'notes',
      BlogPost: 'notes/:slug',

      Admin: {
        screens: {
          AdminHub: 'admin',
          AdminTextbookList: 'admin/textbooks',
          AdminTextbookForm: 'admin/textbooks/new',
          AdminTextbookDetail: 'admin/textbooks/:code',
          AdminChapterForm: 'admin/chapters/form',
          AdminChapterPages: 'admin/chapters/:chapterId/pages',
          AdminPageForm: 'admin/pages/form',
          AdminQuestionList: 'admin/questions',
          AdminQuestionForm: 'admin/questions/form',
          AdminBulkQuestionUpload: 'admin/questions/bulk',
          AdminMentorForm: 'admin/mentors',
          AdminBatchList: 'admin/batches',
          AdminBatchForm: 'admin/batches/form',
          AdminPulseForm: 'admin/pulse',
          AdminDoubts: 'admin/doubts',
        },
      },
    },
  },
};

export default linking;
