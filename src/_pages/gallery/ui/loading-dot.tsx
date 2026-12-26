export function LoadingDot() {
  return (
    <div className='flex items-center gap-2' role='status'>
      {[0, 1, 2].map((index) => (
        <span
          className='size-2.5 animate-pulse rounded-full bg-black dark:bg-white'
          key={index}
          style={{ animationDelay: `${index * 160}ms` }}
        />
      ))}
    </div>
  )
}
