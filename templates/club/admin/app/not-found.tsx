import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="bg-white border border-slate-200 shadow-sm rounded-lg p-8 max-w-md w-full text-center space-y-4">
        <div className="w-12 h-12 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center mx-auto text-lg font-bold">
          404
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Page not found</h2>
          <p className="text-sm text-slate-500 mt-1">
            The admin page or resource you are looking for does not exist.
          </p>
        </div>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-md transition-colors"
          >
            Return to dashboard
          </Link>
        </div>
      </div>
    </div>
  )
}
