# What Safari's processes do while the page is held, and how much memory they take, read every 15 s
for i in $(seq 1 ${1:-14}); do sleep 12; for n in com.apple.WebKit.GPU com.apple.WebKit.WebContent; do for p in $(pgrep -f $n | tail -2); do
  echo "-- $((i * 15)) s $n $(ps -o rss=,%cpu= -p $p)"; if [ $((i % 3)) = 1 ]; then sudo sample $p 1 -mayDie 2>/dev/null | grep -E "^ +[+!:| ]*[0-9]+ " | awk '{ if (match($0, /[0-9]+ /) && substr($0, RSTART, RLENGTH) + 0 > 150) print }' | grep -vE "start_wqthread|mach_msg|_pthread_start|thread_start" | cut -c1-170 | tail -28; fi; done; done; done
