/** One set of Android levels for every module: the phone's Android 14 and up, built against Android 17.2. */
object AndroidLevels {
  const val COMPILE = 37

  /** Compose 1.13 needs Android 17's second minor release to compile against. */
  const val COMPILE_MINOR = 2
  const val TARGET = 37
  const val MIN = 34
  const val JAVA = 17
}
